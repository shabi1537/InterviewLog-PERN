const { Model, DataTypes } = require("sequelize");

class Friendship extends Model {
  static initModel(sequelize) {
    Friendship.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },

        user_one: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: "users",
            key: "id",
          },
          onDelete: "CASCADE",
        },

        user_two: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: "users",
            key: "id",
          },
          onDelete: "CASCADE",
        },

        sender_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        receiver_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        status: {
          type: DataTypes.ENUM("PENDING", "ACCEPTED", "BLOCKED"),
          allowNull: false,
        },

        blocked_by: {
          type: DataTypes.UUID,
          allowNull: true,
        },
      },
      {
        sequelize,
        modelName: "Friendship",
        tableName: "friendships",
        timestamps: true,
        underscored: true,
        indexes: [
          {
            unique: true,
            fields: ["user_one", "user_two"],
          },
        ],
      }
    );

    return Friendship;
  }

  static associate(models) {
    Friendship.belongsTo(models.User, {
      foreignKey: "user_one",
      as: "userOne",
    });

    Friendship.belongsTo(models.User, {
      foreignKey: "user_two",
      as: "userTwo",
    });

    Friendship.belongsTo(models.User, {
      foreignKey:'sender_id',
      as:'sender'
    })

    Friendship.belongsTo(models.User, {
      foreignKey: 'receiver_id',
      as: 'receiver'
    })
  }
}

module.exports = Friendship;
