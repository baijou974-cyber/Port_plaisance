require("dotenv").config();

const express = require("express");

const connectDB = require("../../config/database");

const bcrypt = require("bcrypt");

const session = require("express-session");

const swaggerUi = require("swagger-ui-express");
const swaggerJsDoc = require("swagger-jsdoc");

const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "API Port de Plaisance Russell",
            version: "1.0.0",
            description: "Documentation de l'API du Port de Plaisance Russell"
        },
        servers: [
            {
                url: "http://localhost:3000"
            }
        ]
    },
    apis: ["./assets/js/server.js"]
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

const app = express();

app.set("view engine", "ejs");

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 1000 * 60 * 60
    }
}));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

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
    res.render("index");
});

app.get("/login", (req, res) => {
    res.render("login");
});

/**
 * @swagger
 * /catways:
 *   get:
 *     summary: Récupérer la liste de tous les catways
 *     tags: [Catways]
 *     responses:
 *       200:
 *         description: Liste des catways récupérée avec succès
 *       500:
 *         description: Erreur lors de la récupération des catways
 */

app.get("/test", (req, res) => {
    res.send("Le serveur fonctionne !");
});

app.get("/catways", async (req, res) => {
    try {
        console.log("Route MongoDB appelée");

        console.log("Base utilisée :", Catway.db.name);
        console.log("Collection utilisée :", Catway.collection.name);

        const catways = await Catway.find();

        console.log("Nombre de catways :", catways.length);

        res.json(catways);

    } catch (error) {
        console.error("Erreur MongoDB :", error);

       res.status(500).json({
        message: "Erreur lors de la récupération des catways",
        erreur: error.message
});
    }
});

/**
 * @swagger
 * /catways/{id}:
 *   get:
 *     summary: Récupérer un catway par son numéro
 *     tags: [Catways]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *     responses:
 *       200:
 *         description: Catway récupéré avec succès
 *       404:
 *         description: Catway introuvable
 *       500:
 *         description: Erreur lors de la récupération du catway
 */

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

/**
 * @swagger
 * /catways:
 *   post:
 *     summary: Ajouter un nouveau catway
 *     tags: [Catways]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - catwayNumber
 *               - catwayType
 *               - catwayState
 *             properties:
 *               catwayNumber:
 *                 type: integer
 *                 example: 25
 *               catwayType:
 *                 type: string
 *                 enum: [long, short]
 *                 example: long
 *               catwayState:
 *                 type: string
 *                 example: Disponible
 *     responses:
 *       201:
 *         description: Catway créé avec succès
 *       500:
 *         description: Erreur lors de la création du catway
 */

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

/**
 * @swagger
 * /catways/{id}/reservations:
 *   get:
 *     summary: Récupérer toutes les réservations d'un catway
 *     tags: [Reservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *     responses:
 *       200:
 *         description: Liste des réservations récupérée avec succès
 *       500:
 *         description: Erreur lors de la récupération des réservations
 */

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

/**
 * @swagger
 * /catway/{id}/reservations/{idReservation}:
 *   get:
 *     summary: Récupérer une réservation précise
 *     tags: [Reservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *       - in: path
 *         name: idReservation
 *         required: true
 *         schema:
 *           type: string
 *         description: Identifiant de la réservation
 *     responses:
 *       200:
 *         description: Réservation récupérée avec succès
 *       404:
 *         description: Réservation introuvable
 *       500:
 *         description: Erreur lors de la récupération de la réservation
 */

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

/**
 * @swagger
 * /catways/{id}/reservations:
 *   post:
 *     summary: Créer une réservation pour un catway
 *     tags: [Reservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - clientName
 *               - boatName
 *               - startDate
 *               - endDate
 *             properties:
 *               clientName:
 *                 type: string
 *                 example: Jean Dupont
 *               boatName:
 *                 type: string
 *                 example: Le Neptune
 *               startDate:
 *                 type: string
 *                 example: "2026-12-10"
 *               endDate:
 *                 type: string
 *                 example: "2026-12-15"
 *     responses:
 *       201:
 *         description: Réservation créée avec succès
 *       500:
 *         description: Erreur lors de la création de la réservation
 */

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

/**
 * @swagger
 * /catways/{id}:
 *   put:
 *     summary: Modifier l'état d'un catway
 *     tags: [Catways]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway à modifier
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - catwayState
 *             properties:
 *               catwayState:
 *                 type: string
 *                 example: En maintenance
 *     responses:
 *       200:
 *         description: État du catway modifié avec succès
 *       404:
 *         description: Catway introuvable
 *       500:
 *         description: Erreur lors de la modification du catway
 */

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

/**
 * @swagger
 * /catways/{id}:
 *   delete:
 *     summary: Supprimer un catway
 *     tags: [Catways]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway à supprimer
 *     responses:
 *       200:
 *         description: Catway supprimé avec succès
 *       404:
 *         description: Catway introuvable
 *       500:
 *         description: Erreur lors de la suppression du catway
 */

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

/**
 * @swagger
 * /catway/{id}/reservations/{idReservation}:
 *   put:
 *     summary: Modifier une réservation
 *     tags: [Reservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *       - in: path
 *         name: idReservation
 *         required: true
 *         schema:
 *           type: string
 *         description: Identifiant de la réservation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               clientName:
 *                 type: string
 *                 example: Jean Dupont
 *               boatName:
 *                 type: string
 *                 example: Le Neptune
 *               startDate:
 *                 type: string
 *                 example: "2026-12-10"
 *               endDate:
 *                 type: string
 *                 example: "2026-12-15"
 *     responses:
 *       200:
 *         description: Réservation modifiée avec succès
 *       404:
 *         description: Réservation introuvable
 *       500:
 *         description: Erreur lors de la modification de la réservation
 */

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

/**
 * @swagger
 * /catway/{id}/reservations/{idReservation}:
 *   delete:
 *     summary: Supprimer une réservation
 *     tags: [Reservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro du catway
 *       - in: path
 *         name: idReservation
 *         required: true
 *         schema:
 *           type: string
 *         description: Identifiant de la réservation
 *     responses:
 *       200:
 *         description: Réservation supprimée avec succès
 *       404:
 *         description: Réservation introuvable
 *       500:
 *         description: Erreur lors de la suppression de la réservation
 */

app.delete("/catway/:id/reservations/:idReservation", async (req, res) => {
    try {
        const reservation = await Reservation.findOneAndDelete({
            _id: req.params.idReservation,
            catwayNumber: Number(req.params.id)
        });

        if (!reservation) {
            return res.status(404).json({
                message: "Réservation introuvable"
            });
        }

        res.json({
            message: "Réservation supprimée avec succès"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la suppression de la réservation"
        });
    }
});

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Récupérer la liste de tous les utilisateurs
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Liste des utilisateurs récupérée avec succès
 *       500:
 *         description: Erreur lors de la récupération des utilisateurs
 */

app.get("/users", async (req, res) => {
    try {
        const users = await User.find().select("-password");
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la récupération des utilisateurs"
        });
    }
});

/**
 * @swagger
 * /users/{email}:
 *   get:
 *     summary: Récupérer un utilisateur par son adresse e-mail
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Adresse e-mail de l'utilisateur
 *     responses:
 *       200:
 *         description: Utilisateur récupéré avec succès
 *       404:
 *         description: Utilisateur introuvable
 *       500:
 *         description: Erreur lors de la récupération de l'utilisateur
 */

app.get("/users/:email", async (req, res) => {
    try {
        const user = await User.findOne({
            email: req.params.email
            }).select("-password");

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

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Créer un nouvel utilisateur
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 example: Jean Dupont
 *               email:
 *                 type: string
 *                 example: jean@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Exemple123!
 *     responses:
 *       201:
 *         description: Utilisateur créé avec succès
 *       500:
 *         description: Erreur lors de la création de l'utilisateur
 */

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

/**
 * @swagger
 * /users/{email}:
 *   put:
 *     summary: Modifier un utilisateur
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Adresse e-mail de l'utilisateur à modifier
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 example: Jean Dupont
 *               password:
 *                 type: string
 *                 format: password
 *                 example: NouveauMotDePasse123!
 *     responses:
 *       200:
 *         description: Utilisateur modifié avec succès
 *       404:
 *         description: Utilisateur introuvable
 *       500:
 *         description: Erreur lors de la modification de l'utilisateur
 */

app.put("/users/:email", async (req, res) => {
    try {
        const updates = {
            username: req.body.username
        };

        if (req.body.password) {
            updates.password = await bcrypt.hash(req.body.password, 10);
        }

        const user = await User.findOneAndUpdate(
            { email: req.params.email },
            updates,
            { new: true, runValidators: true, projection: { password: 0 } }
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

/**
 * @swagger
 * /users/{email}:
 *   delete:
 *     summary: Supprimer un utilisateur
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Adresse e-mail de l'utilisateur à supprimer
 *     responses:
 *       200:
 *         description: Utilisateur supprimé avec succès
 *       404:
 *         description: Utilisateur introuvable
 *       500:
 *         description: Erreur lors de la suppression de l'utilisateur
 */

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

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Connecter un utilisateur
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: jean@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Exemple123!
 *     responses:
 *       302:
 *         description: Connexion réussie, redirection vers le tableau de bord
 *       401:
 *         description: Identifiants incorrects
 *       500:
 *         description: Erreur lors de la connexion
 */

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

        res.redirect("/dashboard");

    }    catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la connexion"
        });
    }
});

app.get("/dashboard", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const today = new Date();

        const reservations = await Reservation.find();

        res.render("dashboard", {
            user: req.session.user,
            reservations: reservations
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement du tableau de bord");
    }
});

app.get("/catways-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const catways = await Catway.find();

        res.render("catways", {
            catways: catways
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement des catways");
    }
});

app.post("/catways-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const newCatway = new Catway({
            catwayNumber: req.body.catwayNumber,
            catwayType: req.body.catwayType,
            catwayState: req.body.catwayState
        });

        await newCatway.save();

        res.redirect("/catways-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de l'ajout du catway");
    }
});

app.post("/catways-page/:id/update", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        await Catway.findOneAndUpdate(
            { catwayNumber: req.params.id },
            { catwayState: req.body.catwayState },
            { new: true, runValidators: true }
        );

        res.redirect("/catways-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la modification du catway");
    }
});

app.post("/catways-page/:id/delete", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        await Catway.findOneAndDelete({
            catwayNumber: req.params.id
        });

        res.redirect("/catways-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la suppression du catway");
    }
});

app.get("/reservations-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const reservations = await Reservation.find();

        res.render("reservations", {
            reservations: reservations
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement des réservations");
    }
});

app.get("/users-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const users = await User.find().select("-password");

        res.render("users", {
            users: users
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement des utilisateurs");
    }
});

app.post("/users-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);

        const newUser = new User({
            username: req.body.username,
            email: req.body.email,
            password: hashedPassword
        });

        await newUser.save();

        res.redirect("/users-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de l'ajout de l'utilisateur");
    }
});

app.post("/users-page/:id/update", async (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    try {
        const updates = {
            username: req.body.username
        };

        // On modifie le mot de passe uniquement s'il est renseigné
        if (req.body.password) {
            updates.password = await bcrypt.hash(req.body.password, 10);
        }

        await User.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        res.redirect("/users-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la modification de l'utilisateur");
    }
});

app.post("/users-page/:id/delete", async (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    try {
        const userToDelete = await User.findById(req.params.id);

        if (!userToDelete) {
            return res.status(404).send("Utilisateur introuvable");
        }

        // Empêcher la suppression de son propre compte
        if (userToDelete.email === req.session.user.email) {
            return res.status(403).send("Tu ne peux pas supprimer ton propre compte");
        }

        await User.findByIdAndDelete(req.params.id);

        res.redirect("/users-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la suppression de l'utilisateur");
    }
});

app.post("/reservations-page", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const newReservation = new Reservation({
            catwayNumber: req.body.catwayNumber,
            clientName: req.body.clientName,
            boatName: req.body.boatName,
            startDate: req.body.startDate,
            endDate: req.body.endDate
        });

        await newReservation.save();

        res.redirect("/reservations-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de l'ajout de la réservation");
    }
});

app.post("/reservations-page/:id/update", async (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    try {
        await Reservation.findByIdAndUpdate(
            req.params.id,
            {
                clientName: req.body.clientName,
                boatName: req.body.boatName,
                startDate: req.body.startDate,
                endDate: req.body.endDate
            },
            { new: true, runValidators: true }
        );

        res.redirect("/reservations-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la modification de la réservation");
    }
});

app.post("/reservations-page/:id/delete", async (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    try {
        await Reservation.findByIdAndDelete(req.params.id);

        res.redirect("/reservations-page");

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors de la suppression de la réservation");
    }
});

/**
 * @swagger
 * /logout:
 *   get:
 *     summary: Déconnecter l'utilisateur
 *     tags: [Authentification]
 *     responses:
 *       302:
 *         description: Déconnexion réussie, redirection vers la page d'accueil
 *       500:
 *         description: Erreur lors de la déconnexion
 */

app.get("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Erreur lors de la déconnexion"
            });
        }

        res.clearCookie("connect.sid");

        res.redirect("/");
    });
});

const PORT = process.env.PORT || 3000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Serveur lancé sur le port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Impossible de démarrer le serveur :", error);
    });
