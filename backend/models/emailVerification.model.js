const { Model, DataTypes } = require("sequelize");

class EmailVerification extends Model {
    static initModel(sequelize) {
        EmailVerification.init(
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
                    allowNull: false, // already hashed
                },

                start_date: {
                    type: DataTypes.STRING,
                    allowNull: false,
                },

                end_date: {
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

                college_name: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                college_id: {
                    type: DataTypes.UUID,
                    allowNull: true,
                    references: { model: 'colleges', key: 'id' },
                    onDelete: 'RESTRICT',
                },
                avatar_key: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },

                token: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                    unique: true,
                },

                expires_at: {
                    type: DataTypes.DATE,
                    allowNull: false,
                },
            },
            {
                sequelize,
                modelName: "EmailVerification",
                tableName: "email_verifications",
                timestamps: true,
                underscored: true,
            }
        );

        return EmailVerification;
    }
}

module.exports = EmailVerification;
