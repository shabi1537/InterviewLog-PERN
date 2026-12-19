const { Model, DataTypes } = require("sequelize");

class PasswordReset extends Model {
  static initModel(sequelize) {
    PasswordReset.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },

        email: {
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
        modelName: "PasswordReset",
        tableName: "password_resets",
        timestamps: true,
        underscored: true,
      }
    );

    return PasswordReset;
  }
}

module.exports = PasswordReset;
