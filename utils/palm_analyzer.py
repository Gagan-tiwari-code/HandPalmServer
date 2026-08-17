import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import json
import sys
import os
import urllib.request

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
MODEL_PATH = os.path.join(os.path.dirname(__file__), "hand_landmarker.task")

def download_model():
    if not os.path.exists(MODEL_PATH):
        print(f"Downloading MediaPipe model to {MODEL_PATH}...", file=sys.stderr)
        try:
            urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
            print("Download completed successfully.", file=sys.stderr)
        except Exception as e:
            print(f"Failed to download model: {e}", file=sys.stderr)
            raise e

def analyze_palm(image_path):
    if not os.path.exists(image_path):
        return {"error": f"Image file does not exist: {image_path}"}

    try:
        download_model()
    except Exception as e:
        return {"error": f"Failed to load MediaPipe model: {e}"}

    # Initialize the Hand Landmarker Tasks API
    base_options = python.BaseOptions(model_asset_path=MODEL_PATH)
    options = vision.HandLandmarkerOptions(base_options=base_options, num_hands=1)
    
    with vision.HandLandmarker.create_from_options(options) as landmarker:
        # Load the input image
        mp_image = mp.Image.create_from_file(image_path)
        
        # Detect hand landmarks
        detection_result = landmarker.detect(mp_image)

        if not detection_result.hand_landmarks:
            return {
                "hand_detected": False,
                "hand_shape": "Unknown",
                "personality": "No hand detected. Please position your palm inside the guide outline.",
                "landmarks": []
            }

        # Extract landmarks (from the first detected hand)
        landmarks = []
        hand_landmarks = detection_result.hand_landmarks[0]
        h, w = mp_image.height, mp_image.width
        
        for id, lm in enumerate(hand_landmarks):
            landmarks.append({
                "id": id,
                "x": lm.x,
                "y": lm.y,
                "z": lm.z,
                "pixel_x": int(lm.x * w),
                "pixel_y": int(lm.y * h)
            })

        # Perform hand shape classification based on Week33.pdf
        # Length of palm is measured from the wrist (landmark 0) to the bottom of the fingers (middle finger MCP, landmark 9).
        # Width of palm can be estimated by the distance between index finger MCP (landmark 5) and pinky finger MCP (landmark 17).
        # Length of finger can be estimated by the middle finger length: distance from middle finger MCP (landmark 9) to tip (landmark 12).
        
        wrist = landmarks[0]
        mid_mcp = landmarks[9]
        mid_tip = landmarks[12]
        index_mcp = landmarks[5]
        pinky_mcp = landmarks[17]

        # Calculate pixel-space Euclidean distances
        def get_distance(p1, p2):
            return ((p1["pixel_x"] - p2["pixel_x"])**2 + (p1["pixel_y"] - p2["pixel_y"])**2)**0.5

        palm_length = get_distance(wrist, mid_mcp)
        palm_width = get_distance(index_mcp, pinky_mcp)
        finger_length = get_distance(mid_mcp, mid_tip)

        # Classifications from Week33.pdf:
        # 1. Earth: broad, square palms and fingers, length of palm equals length of fingers.
        # 2. Air: square or rectangular palms with long fingers, length of palm is less than length of fingers.
        # 3. Water: long, sometimes oval-shaped palm, with long, flexible, conical fingers; length of palm equals length of fingers.
        # 4. Fire: square or rectangular palm, flushed or pink skin, and shorter fingers; length of palm is greater than length of fingers.
        
        # Ratios
        ratio_palm_to_finger = palm_length / (finger_length if finger_length > 0 else 1)
        ratio_width_to_length = palm_width / (palm_length if palm_length > 0 else 1)

        # Classification logic based on Week33.pdf specifications:
        if ratio_palm_to_finger > 1.15:
            hand_shape = "Fire"
            personality = "Spontaneous, enthusiastic, and optimistic. Sometimes egotistical, impulsive, and insensitive. Extrovert who acts boldly and instinctively."
        elif ratio_palm_to_finger < 0.85:
            hand_shape = "Air"
            personality = "Sociable, talkative, and witty. Can be shallow, spiteful, and cold. Comfortable with the mental and the intangible, doing things in different and radical ways."
        else:
            # Equal length (0.85 to 1.15)
            if ratio_width_to_length > 0.9:
                hand_shape = "Earth"
                personality = "Solid values and energy, sometimes stubborn. Practical and responsible, sometimes materialistic. Comfortable working with hands and the tangible."
            else:
                hand_shape = "Water"
                personality = "Creative, perceptive, and sympathetic. Can be moody, emotional, and inhibited. Introverted, does things quietly and intuitively."

        # Return structured details
        return {
            "hand_detected": True,
            "hand_shape": hand_shape,
            "personality": personality,
            "ratios": {
                "palm_to_finger": round(ratio_palm_to_finger, 2),
                "width_to_length": round(ratio_width_to_length, 2)
            },
            "landmarks": landmarks,
            "lines": {
                "heart": "Begins in-between the middle and index fingers: caring and understanding. Long and curvy: freely expresses emotions.",
                "head": "Curved, sloping line: creativity. Deep, long line: thinking is clear and focused.",
                "life": "Curves completely around the thumb: good physical and mental health. Long and deep: vitality."
            }
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No image path provided"}))
        sys.exit(1)

    img_path = sys.argv[1]
    result = analyze_palm(img_path)
    print(json.dumps(result))
