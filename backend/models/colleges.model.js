const { Model, DataTypes } = require("sequelize");

class College extends Model {
    static initModel(sequelize) {
        College.init(
            {
                id: {
                    type: DataTypes.UUID,
                    defaultValue: DataTypes.UUIDV4,
                    primaryKey: true,
                },
                name: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                aishe_code: { type: DataTypes.TEXT, allowNull: true },
                state_name: { type: DataTypes.TEXT, allowNull: true },
                district_name: { type: DataTypes.TEXT, allowNull: true },
                institution_category: { type: DataTypes.TEXT, allowNull: true },
                directory_source: { type: DataTypes.TEXT, allowNull: true },
                source_survey_year: { type: DataTypes.INTEGER, allowNull: true },
            },
            {
                sequelize,
                modelName: "College",
                tableName: "colleges",
                timestamps: true,
                underscored: true,
            }
        );

        return College;
    }

    static associate(models) {
        College.hasMany(models.User, {
            foreignKey: "college_id",
            as: "users",
        });

        College.hasMany(models.Interview, {
            foreignKey: "college_id",
            as: "interviews",
        });
    }
}

module.exports = College;
