require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Joi = require("joi");
const mongoose = require("mongoose");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.static("public"));
app.use(express.json());
app.use(cors());

fs.mkdirSync("./public/images/", { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./public/images/");
    },
    filename: (req, file, cb) => {
        const filename = Date.now() + "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname).toLowerCase();

        cb(null, filename);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const validType = [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp"
        ].includes(file.mimetype);

        const validExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(
            file.originalname
        );

        if (!validType || !validExtension) {
            const error = new Error(
                "Choose a JPG, PNG, GIF, or WebP picture."
            );

            error.status = 400;
            return cb(error);
        }

        cb(null, true);
    }
});

const studies = [
    {
        "_id": 1,
        "unit": "UNIT 1",
        "title": "Native Americans, Early Encounters & Colonial Development",
        "description": "Review early American civilizations, Native American communities, European exploration, and colonial development.",
        "video_url": "https://www.youtube.com/embed/TTYOQ05oDOI",
        "video_title": "Unit 1 lesson video",
        "review_link": "units.html#unit-one",
        "review_text": "Review Unit 1 topics"
    },
    {
        "_id": 2,
        "unit": "UNIT 2",
        "title": "The Road to Independence",
        "description": "Review the conflicts between Great Britain and the colonies that led Americans toward independence.",
        "video_url": "https://www.youtube.com/embed/Wyip07JxiT4",
        "video_title": "Unit 2 lesson video",
        "review_link": "units.html#unit-two",
        "review_text": "Review Unit 2 topics"
    },
    {
        "_id": 3,
        "unit": "UNIT 3",
        "title": "A New Nation - The U.S. Constitution",
        "description": "Review the American Revolution, Articles of Confederation, and the creation of the Constitution.",
        "video_url": "https://www.youtube.com/embed/3sIKptbAAV0",
        "video_title": "Unit 3 lesson video",
        "review_link": "units.html#unit-three",
        "review_text": "Review Unit 3 topics"
    },
    {
        "_id": 4,
        "unit": "UNIT 4",
        "title": "A Nation Grows - Expansion & Reform",
        "description": "Review the early republic, westward expansion, and reform movements that changed American society.",
        "video_url": "https://www.youtube.com/embed/Q16OZkgSXfM",
        "video_title": "Unit 4 lesson video",
        "review_link": "units.html#unit-four",
        "review_text": "Review Unit 4 topics"
    },
    {
        "_id": 5,
        "unit": "UNIT 5",
        "title": "A Nation Divided - The Civil War",
        "description": "Review sectionalism, slavery, the Civil War, and the changes that reshaped the United States.",
        "video_url": "https://www.youtube.com/embed/tsxmyL7TUJg",
        "video_title": "Unit 5 lesson video",
        "review_link": "units.html#unit-five",
        "review_text": "Review Unit 5 topics"
    }
];

const resourceSchema = new mongoose.Schema({
    title: String,
    description: String,
    url: String,
    main_image: String
});

const Resource = mongoose.model("Resource", resourceSchema);

const validateResource = (resource) => {
    const schema = Joi.object({
        title: Joi.string().trim().min(3).max(80).required(),
        description: Joi.string().trim().min(10).max(500).required(),
        url: Joi.string()
            .trim()
            .max(500)
            .pattern(/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::\d{1,5})?(?:[/?#][^\s]*)?$/i)
            .required()
    }).required();

    return schema.validate(resource);
};

const validateResourceId = (id) => {
    return Joi.string()
        .hex()
        .length(24)
        .required()
        .validate(id);
};

app.get("/api/studies", (req, res) => {
    res.send(studies);
});

app.get("/api/useful-links", async (req, res) => {
    const resources = await Resource.find();

    res.send(resources);
});

app.post("/api/useful-links", upload.single("img"), async (req, res) => {
    const result = validateResource(req.body);

    if (result.error) {
        return res.status(400).json({
            message: result.error.details[0].message
        });
    }

    if (!req.file) {
        return res.status(400).json({
            message: "Please choose a picture for the resource."
        });
    }

    const resource = new Resource({
        title: result.value.title,
        description: result.value.description,
        url: result.value.url
    });

    if (req.file) {
        resource.main_image = req.file.filename;
    }

    const newResource = await resource.save();

    return res.status(201).json(newResource);
});

app.put("/api/useful-links/:id", upload.single("img"), async (req, res) => {
    const idResult = validateResourceId(req.params.id);

    if (idResult.error) {
        return res.status(400).json({
            message: "Invalid resource ID."
        });
    }

    const result = validateResource(req.body);

    if (result.error) {
        return res.status(400).json({
            message: result.error.details[0].message
        });
    }

    const fieldsToUpdate = {
        title: result.value.title,
        description: result.value.description,
        url: result.value.url
    };

    if (req.file) {
        fieldsToUpdate.main_image = req.file.filename;
    }

    const success = await Resource.updateOne(
        { _id: idResult.value },
        fieldsToUpdate
    );

    if (success.matchedCount === 0) {
        return res.status(404).json({
            message: "Resource not found."
        });
    }

    const resource = await Resource.findById(idResult.value);

    return res.status(200).json(resource);
});

app.delete("/api/useful-links/:id", async (req, res) => {
    const idResult = validateResourceId(req.params.id);

    if (idResult.error) {
        return res.status(400).json({
            message: "Invalid resource ID."
        });
    }

    const resource = await Resource.findByIdAndDelete(
        idResult.value
    );

    if (!resource) {
        return res.status(404).json({
            message: "Resource not found."
        });
    }

    return res.status(200).json({
        message: "Resource deleted successfully.",
        _id: resource._id
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            message: error.code === "LIMIT_FILE_SIZE"
                ? "The picture must be 5 MB or smaller."
                : "Please upload one picture using the picture field."
        });
    }

    if (error.status === 400) {
        return res.status(400).json({
            message: error.message
        });
    }

    console.error(error.message);

    return res.status(500).json({
        message: "Could not complete the request. Please try again."
    });
});

const port = process.env.PORT || 3001;

const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB.");

        app.listen(port, "0.0.0.0", () => {
            console.log(`Thank god nothing is broken ${port}`);
        });
    } catch (error) {
        console.error("Server is cooked buddy:", error.message);
        process.exit(1);
    }
};

startServer();