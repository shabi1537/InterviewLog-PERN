const fs = require("fs");
const path = require("path");
const { sequelize } = require("../config/db");  // ← reuse your existing sequelize
const db = {};

const basename = path.basename(__filename);

// 1. Load all model files automatically
fs.readdirSync(__dirname)
    .filter((file) => {
        return (
            file !== basename &&
            file.endsWith(".js")
        );
    })
    .forEach((file) => {
        const modelClass = require(path.join(__dirname, file));

        if (typeof modelClass.initModel === "function") {
            const model = modelClass.initModel(sequelize);
            db[model.name] = model;
        }
    });

// 2. Run associations
Object.keys(db).forEach((modelName) => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

// Export models + sequelize connection
db.sequelize = sequelize;


module.exports = db;
