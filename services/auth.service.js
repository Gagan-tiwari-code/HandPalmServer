const bcrypt = require("bcrypt");
const db = require("../config/db");
const { generateToken } = require("../utils/jwt");

const login = async (identifier, password) => {

    const [users] = await db.execute(
        "SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1",
        [identifier, identifier]
    );

    if (users.length === 0) {
        throw new Error("Invalid email, phone number or password");
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!passwordMatch) {
        throw new Error("Invalid email, phone number or password");
    }

    const token = generateToken(user);

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        },
        token
    };
};

const registration = async (email, password, name, dob, phone, gender) => {

    const [users] = await db.execute(
        "SELECT * FROM users WHERE email = ? LIMIT 1",
        [email]
    );

    if (users.length > 0) {
        throw new Error("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let formattedDob = dob;
    if (dob && /^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
        const [day, month, year] = dob.split("/");
        formattedDob = `${year}-${month}-${day}`;
    }

    const [result] = await db.execute(
        "INSERT INTO users (email, password, name, dob, phone, gender) VALUES (?, ?, ?, ?, ?, ?)",
        [email, hashedPassword, name, formattedDob, phone, gender]
    );

    const user = {
        id: result.insertId,
        email,
        name
    };

    const token = generateToken(user);

    return {
        user,
        token
    };
};

const forgetPassword = async (identifier, password) => {

    const [users] = await db.execute(
        "SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1",
        [identifier, identifier]
    );

    if (users.length === 0) {
        throw new Error("Invalid email, phone number or password");
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!passwordMatch) {
        throw new Error("Invalid email, phone number or password");
    }

    const token = generateToken(user);

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        },
        token
    };


};

module.exports = {
    login,
    registration,
    forgetPassword
};