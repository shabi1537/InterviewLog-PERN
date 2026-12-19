const { Model, DataTypes } = require("sequelize");

class Conversation extends Model {
  static initModel(sequelize) {
    Conversation.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },

        user_one_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        user_two_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        // Helps chat list performance
        last_message_text: {
          type: DataTypes.TEXT,
          allowNull: true,
        },

        last_message_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },

        // unread count per user
        user_one_unread: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
        },

        user_two_unread: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
        },

        // Soft delete for chat without losing DB integrity
        is_deleted: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
        }
      },
      {
        sequelize,
        modelName: "Conversation",
        tableName: "conversations",
        timestamps: true,
        underscored: true,

        indexes: [
          {
            unique: true,
            fields: ["user_one_id", "user_two_id"],
          },
          {
            fields: ["last_message_at"],
          }
        ],
      }
    );

    return Conversation;
  }

  static associate(models) {
    Conversation.belongsTo(models.User, {
      foreignKey: "user_one_id",
      as: "userOne",
    });

    Conversation.belongsTo(models.User, {
      foreignKey: "user_two_id",
      as: "userTwo",
    });

    Conversation.hasMany(models.Message, {
      foreignKey: "conversation_id",
      as: "messages",
      onDelete: "CASCADE",
    });
  }
}

module.exports = Conversation;
