const { Model, DataTypes } = require("sequelize");

class User extends Model {
    static initModel(sequelize) {
        User.init(
            {
                id: {
                    type: DataTypes.UUID,
                    defaultValue: DataTypes.UUIDV4,
                    primaryKey: true,
                },
                full_name: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                email: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                    unique: true,
                },
                password: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                start_date: {
                    // type: DataTypes.DATEONLY,
                    type: DataTypes.STRING,
                    allowNull: false,
                },
                end_date: {
                    // type: DataTypes.DATEONLY,
                    type: DataTypes.STRING,
                    allowNull: false,
                },
                branch: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                stream: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                role: {
                    type: DataTypes.ENUM('USER', 'ADMIN'),
                    allowNull: false,
                    defaultValue: 'USER'
                },

                // ONLY this should stay (foreign key)
                college_id: {
                    type: DataTypes.UUID,
                    allowNull: false,
                    references: {
                        model: "colleges",
                        key: "id",
                    },
                    onDelete: "CASCADE",
                },
                refresh_token: {
                    type: DataTypes.TEXT,
                    allowNull: true
                },

                is_active: {
                    type: DataTypes.BOOLEAN,
                    allowNull: false,
                    defaultValue: true,
                },

                avatar_type: {
                    type: DataTypes.ENUM('PRESET'),
                    allowNull: false,
                    defaultValue: 'PRESET',
                },

                avatar_key: {
                    type: DataTypes.STRING,
                    allowNull: false,
                    defaultValue: 'default',
                },

            },

            {
                sequelize,
                modelName: "User",
                tableName: "users",
                timestamps: true,
                underscored: true,
            }
        );

        return User;
    }

    static associate(models) {
        User.belongsTo(models.College, {
            foreignKey: "college_id",
            as: "college",
        });

        User.hasMany(models.Interview, {
            foreignKey: "user_id",
            as: "interviews",
        });
    }
}

module.exports = User;
