const authService = require("../services/auth.service");

const login = async (req, res) => {

    try {

        const { email, phone, username, password } = req.body;
        const identifier = email || phone || username;

        if (!identifier || !password) {
            return res.status(400).json({
                success: false,
                message: "Email or phone number, and password are required"
            });
        }

        const result = await authService.login(
            identifier,
            password
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        });

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: error.message
        });
    }
};

const registration = async (req, res) => {
    try {
          
        const {email,password,name,dob,phone,gender} = req.body

        if(!email || !password || !name || !dob || !phone || !gender){
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }
        
        const user = await authService.registration(
            email,
            password,
            name,
            dob,
            phone,
            gender
        );

        return res.status(200).json({
            success: true,
            message: "Registration successful",
            data: user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
const forgetPassword = async (req, res) => {
    try {
        const { email, phone, username, password } = req.body;
        const identifier = email || phone || username;

        if (!identifier || !password) {
            return res.status(400).json({
                success: false,
                message: "Email or phone number, and password are required"
            });
        }
         const forgetPasswordResult = await authService.forgetPassword(
            identifier,
            password
         );
         return res.status(200).json({
            success: true,
            message: "Password reset successful",
            data: forgetPasswordResult
         });
        
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

module.exports = {
    login,
    registration,
    forgetPassword
};