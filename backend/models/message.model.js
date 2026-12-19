const { Model, DataTypes } = require("sequelize");

class Message extends Model {
  static initModel(sequelize) {
    Message.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },

        conversation_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        sender_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },

        content: {
          type: DataTypes.TEXT,
          allowNull: false,
        },

        // for future Delivery / Seen status
        status: {
          type: DataTypes.ENUM("SENT", "DELIVERED", "SEEN"),
          defaultValue: "SENT",
        },

        // Soft delete allows “delete for me”
        is_deleted: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
        },
      },
      {
        sequelize,
        modelName: "Message",
        tableName: "messages",
        timestamps: true,
        underscored: true,

        indexes: [
          { fields: ["conversation_id"] },
          { fields: ["sender_id"] },
          { fields: ["created_at"] },
        ],
      }
    );

    return Message;
  }

  static associate(models) {
    Message.belongsTo(models.Conversation, {
      foreignKey: "conversation_id",
      as: "conversation",
      onDelete: "CASCADE",
    });

    Message.belongsTo(models.User, {
      foreignKey: "sender_id",
      as: "sender",
    });
  }
}

module.exports = Message;
