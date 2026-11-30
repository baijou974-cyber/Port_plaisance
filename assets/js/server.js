const express = require("express");

const connectDB = require("../../config/database");

const bcrypt = require("bcrypt");

const session = require("express-session");

const app = express();

app.set("view engine", "ejs");

app.use(express.json());

app.use(session({
    secret: "port-plaisance-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 1000 * 60 * 60
    }
}));

const Catway = require("../../models/Catway");

const Reservation = require("../../models/Reservation");

const reservations = require("../../reservations.json");

const User = require("../../models/user.js");

const importReservations = async () => {
    try {
        const count = await Reservation.countDocuments();

        console.log("Réservations déjà présentes :", count);
        console.log("Réservations dans le fichier :", reservations.length);

        if (count === 0) {
            await Reservation.insertMany(reservations);
            console.log("Réservations importées avec succès !");
        }
    } catch (error) {
        console.error("Erreur lors de l'import des réservations :", error);
    }
};

connectDB().then(() => {
    importReservations();
});

app.get("/" , (req, res) => {
    res.send ("Bienvenue sur le Port de Plaisance Russel");
});

app.get("/catways", async (req, res) => {
    try {
        console.log("Route MongoDB appelée");

        const catways = await Catway.find();

        console.log("Nombre de catways :", catways.length);

        res.json(catways);

    } catch (error) {
        console.error("Erreur MongoDB :", error);

        res.status(500).json({
            message: "Erreur lors de la récupération des catways"
        });
    }
});

app.get("/catways/:id", async (req, res) => {
    try {
        const catway = await Catway.findOne({
            catwayNumber: Number(req.params.id)
        });

        if (!catway) {
            return res.status(404).json({
                message: "Catway introuvable"
            });
        }

        res.json(catway);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la récupération du catway"
        });
    }
});

app.post("/catways", async (req, res) => {
    try {
        const newCatway = new Catway({
            catwayNumber: req.body.catwayNumber,
            catwayType: req.body.catwayType,
            catwayState: req.body.catwayState
        });

        await newCatway.save();

        res.status(201).json(newCatway);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la création du catway"
        });
    }
});

app.get("/catways/:id/reservations", async (req, res) => {
    try {
        const catwayNumber = Number(req.params.id);

        const reservations = await Reservation.find({
            catwayNumber: catwayNumber
        });

        res.json(reservations);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la récupération des réservations"
        });
    }
});

app.get("/catway/:id/reservations/:idReservation", async (req, res) => {
    try {
        const reservation = await Reservation.findOne({
            _id: req.params.idReservation,
            catwayNumber: Number(req.params.id)
        });

        if (!reservation) {
            return res.status(404).json({
                message: "Réservation introuvable"
            });
        }

        res.json(reservation);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la récupération de la réservation"
        });
    }
});

app.post("/catways/:id/reservations", async (req, res) => {
    try {
        const newReservation = new Reservation({
            catwayNumber: Number(req.params.id),
            clientName: req.body.clientName,
            boatName: req.body.boatName,
            startDate: req.body.startDate,
            endDate: req.body.endDate
        });

        await newReservation.save();

        res.status(201).json(newReservation);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la création de la réservation"
        });
    }
});

app.put("/catways/:id", async (req, res) => {
    try {
        const catway = await Catway.findOneAndUpdate(
            { catwayNumber: Number(req.params.id) },
            { catwayState: req.body.catwayState },
            { new: true, runValidators: true }
        );

        if (!catway) {
            return res.status(404).json({
                message: "Catway introuvable"
            });
        }

        res.json(catway);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la modification du catway"
        });
    }
});

app.delete("/catways/:id", async (req, res) => {
    try {
        const catway = await Catway.findOneAndDelete({
            catwayNumber: Number(req.params.id)
        });

        if (!catway) {
            return res.status(404).json({
                message: "Catway introuvable"
            });
        }

        res.json({
            message: "Catway supprimé avec succès"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la suppression du catway"
        });
    }
});

app.put("/catway/:id/reservations/:idReservation", async (req, res) => {
    try {
        const reservation = await Reservation.findOneAndUpdate(
            {
                _id: req.params.idReservation,
                catwayNumber: Number(req.params.id)
            },
            {
                clientName: req.body.clientName,
                boatName: req.body.boatName,
                startDate: req.body.startDate,
                endDate: req.body.endDate
            },
            { new: true, runValidators: true }
        );

        if (!reservation) {
            return res.status(404).json({
                message: "Réservation introuvable"
            });
        }

        res.json(reservation);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la modification de la réservation"
        });
    }
});

app.get("/users", async (req, res) => {
    try {
        const users = await User.find();
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la récupération des utilisateurs"
        });
    }
});

app.get("/users/:email", async (req, res) => {
    try {
        const user = await User.findOne({
            email: req.params.email
        });

        if (!user) {
            return res.status(404).json({
                message: "Utilisateur introuvable"
            });
        }

        res.json(user);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la récupération de l'utilisateur"
        });
    }
});

app.post("/users", async (req, res) => {
    try {
        const newUser = new User({
            username: req.body.username,
            email: req.body.email,
            password: await bcrypt.hash(req.body.password, 10)
        });

        await newUser.save();

        res.status(201).json(newUser);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la création de l'utilisateur"
        });
    }
});

app.put("/users/:email", async (req, res) => {
    try {
        const user = await User.findOneAndUpdate(
            { email: req.params.email },
            {
                username: req.body.username,
                password: await bcrypt.hash(req.body.password, 10)
            },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({
                message: "Utilisateur introuvable"
            });
        }

        res.json(user);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la modification de l'utilisateur"
        });
    }
});

app.delete("/users/:email", async (req, res) => {
    try {
        const user = await User.findOneAndDelete({
            email: req.params.email
        });

        if (!user) {
            return res.status(404).json({
                message: "Utilisateur introuvable"
            });
        }

        res.json({
            message: "Utilisateur supprimé avec succès"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la suppression de l'utilisateur"
        });
    }
});

app.post("/login", async (req, res) => {
    try {
        const user = await User.findOne({
            email: req.body.email
        });

        if (!user) {
            return res.status(401).json({
                message: "Identifiants incorrects"
            });
        }

        const passwordMatch = await bcrypt.compare(
            req.body.password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Identifiants incorrects"
            });
        }

        req.session.user = {
            username: user.username,
            email: user.email
        };

        res.json({
            message: "Connexion réussie",
            user: req.session.user
        });

    }    catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la connexion"
        });
    }
});

app.get("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Erreur lors de la déconnexion"
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Déconnexion réussie"
        });
    });
});

app.listen(3000, () => {
    console.log("Serveur démarré sur le port 3000");
});

