const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect("mongodb://127.0.0.1:27017/port-plaisance");

        console.log("Connexion à MongoDB réussie !");

    } catch (error) {
        console.error("Erreur de connexion à MongoDB :", error);
        throw error;
    }
};

module.exports = connectDB;