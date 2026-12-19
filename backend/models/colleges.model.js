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
                    unique: true,
                    allowNull: false,
                },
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
