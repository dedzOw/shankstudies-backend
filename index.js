require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Joi = require("joi");
const mongoose = require("mongoose");

const app = express();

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

const usefulLinks = [
    {
        "_id": 1,
        "title": "iCivics",
        "description": "Games and civic learning",
        "url": "https://www.icivics.org/games"
    },
    {
        "_id": 2,
        "title": "Khan Academy History",
        "description": "U.S. history review",
        "url": "https://www.khanacademy.org/humanities/us-history"
    },
    {
        "_id": 3,
        "title": "Crash Course U.S. History",
        "description": "History videos",
        "url": "https://thecrashcourse.com/topic/ushistory/"
    },
    {
        "_id": 4,
        "title": "National Archives",
        "description": "Founding documents",
        "url": "https://www.archives.gov/founding-docs"
    }
];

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

// IDs keep increasing even after resources are deleted.
let nextResourceId = Math.max(
    0,
    ...usefulLinks.map((link) => link._id)
) + 1;

const validateResourceId = (id) => {
    return Joi.number()
        .integer()
        .positive()
        .max(Number.MAX_SAFE_INTEGER)
        .required()
        .validate(id);
};

app.get("/api/studies", (req, res) => {
    res.send(studies);
});

app.get("/api/useful-links", (req, res) => {
    res.send(usefulLinks);
});

app.post("/api/useful-links", (req, res) => {
    const result = validateResource(req.body);

    if (result.error) {
        return res.status(400).json({
            message: result.error.details[0].message
        });
    }

    const resource = {
        ...result.value,
        _id: nextResourceId++
    };

    usefulLinks.push(resource);

    return res.status(201).json(resource);
});

app.put("/api/useful-links/:id", (req, res) => {
    const idResult = validateResourceId(req.params.id);

    if (idResult.error) {
        return res.status(400).json({
            message: "Invalid resource ID."
        });
    }

    const index = usefulLinks.findIndex(
        (link) => link._id === idResult.value
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Resource not found."
        });
    }

    const result = validateResource(req.body);

    if (result.error) {
        return res.status(400).json({
            message: result.error.details[0].message
        });
    }

    const resource = {
        ...result.value,
        _id: idResult.value
    };

    usefulLinks[index] = resource;

    return res.status(200).json(resource);
});

app.delete("/api/useful-links/:id", (req, res) => {
    const idResult = validateResourceId(req.params.id);

    if (idResult.error) {
        return res.status(400).json({
            message: "Invalid resource ID."
        });
    }

    const index = usefulLinks.findIndex(
        (link) => link._id === idResult.value
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Resource not found."
        });
    }

    const [resource] = usefulLinks.splice(index, 1);

    return res.status(200).json({
        message: "Resource deleted successfully.",
        _id: resource._id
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