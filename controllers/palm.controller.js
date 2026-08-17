const { execFile } = require("child_process");
const path = require("path");
const db = require("../config/db");

const scan = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No image file provided for palm scan"
            });
        }

        const filePath = path.resolve(req.file.path);
        const scriptPath = path.resolve(path.join(__dirname, "../utils/palm_analyzer.py"));

        console.log(`Running python analyzer on file: ${filePath}`);

        // Execute the python script with the file path as the first argument
        execFile("python", [scriptPath, filePath], async (error, stdout, stderr) => {
            if (error) {
                console.error("Python script execution error:", error);
                console.error("Python stderr:", stderr);
                return res.status(500).json({
                    success: false,
                    message: "Failed to analyze palm image on the server",
                    error: error.message
                });
            }

            try {
                const parsedResult = JSON.parse(stdout.trim());
                
                if (parsedResult.error) {
                    return res.status(400).json({
                        success: false,
                        message: parsedResult.error
                    });
                }

                // Store scan inside database
                // Convert landmarks list to JSON string for storage
                const landmarksJson = JSON.stringify(parsedResult.landmarks);
                const relativeImagePath = `/uploads/${path.basename(filePath)}`;

                const [dbResult] = await db.execute(
                    "INSERT INTO palm_scans (user_id, image_path, hand_shape, palm_to_finger_ratio, width_to_length_ratio, landmarks) VALUES (?, ?, ?, ?, ?, ?)",
                    [
                        req.user.id,
                        relativeImagePath,
                        parsedResult.hand_shape,
                        parsedResult.ratios.palm_to_finger,
                        parsedResult.ratios.width_to_length,
                        landmarksJson
                    ]
                );

                const scanId = dbResult.insertId;

                // Log the findings on the server console
                console.log("==================================================");
                console.log(`✋ PALM SCANNED AND SAVED (SCAN ID: ${scanId}, USER ID: ${req.user.id}):`);
                console.log(`Hand Shape: ${parsedResult.hand_shape}`);
                console.log(`Ratios: ${JSON.stringify(parsedResult.ratios)}`);
                console.log("==================================================");

                return res.status(200).json({
                    success: true,
                    message: "Palm scan completed and saved successfully",
                    data: {
                        scan_id: scanId,
                        ...parsedResult
                    }
                });

            } catch (parseError) {
                console.error("Failed to parse Python stdout:", stdout);
                return res.status(500).json({
                    success: false,
                    message: "Failed to parse analysis results from the server script",
                    error: parseError.message
                });
            }
        });

    } catch (err) {
        console.error("Scan controller error:", err);
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

const getLatestScan = async (req, res) => {
    try {
        const [rows] = await db.execute(
            "SELECT * FROM palm_scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: "No scan history found",
                data: null
            });
        }

        const latestScan = rows[0];
        
        // Parse landmarks back if stored as a string representation
        let parsedLandmarks = latestScan.landmarks;
        if (typeof latestScan.landmarks === "string") {
            try {
                parsedLandmarks = JSON.parse(latestScan.landmarks);
            } catch (e) {
                // Keep as string if parsing fails
            }
        }

        const ratios = {
            palm_to_finger: Number(latestScan.palm_to_finger_ratio),
            width_to_length: Number(latestScan.width_to_length_ratio)
        };

        let personality = "";
        if (latestScan.hand_shape === "Fire") {
            personality = "Spontaneous, enthusiastic, and optimistic. Sometimes egotistical, impulsive, and insensitive. Extrovert who acts boldly and instinctively.";
        } else if (latestScan.hand_shape === "Air") {
            personality = "Sociable, talkative, and witty. Can be shallow, spiteful, and cold. Comfortable with the mental and the intangible, doing things in different and radical ways.";
        } else if (latestScan.hand_shape === "Earth") {
            personality = "Solid values and energy, sometimes stubborn. Practical and responsible, sometimes materialistic. Comfortable working with hands and the tangible.";
        } else if (latestScan.hand_shape === "Water") {
            personality = "Creative, perceptive, and sympathetic. Can be moody, emotional, and inhibited. Introverted, does things quietly and intuitively.";
        } else {
            personality = "Personality readings based on palm contours.";
        }

        return res.status(200).json({
            success: true,
            data: {
                id: latestScan.id,
                image_path: latestScan.image_path,
                hand_shape: latestScan.hand_shape,
                ratios,
                landmarks: parsedLandmarks,
                created_at: latestScan.created_at,
                personality,
                lines: {
                    heart: "Begins in-between the middle and index fingers: caring and understanding. Long and curvy: freely expresses emotions.",
                    head: "Curved, sloping line: creativity. Deep, long line: thinking is clear and focused.",
                    life: "Curves completely around the thumb: good physical and mental health. Long and deep: vitality."
                }
            }
        });

    } catch (err) {
        console.error("Get latest scan error:", err);
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

module.exports = {
    scan,
    getLatestScan
};
