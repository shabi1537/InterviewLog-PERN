const { DataTypes } = require('sequelize');

exports.up = async ({ context: { queryInterface, sequelize } }) => {
    await sequelize.transaction(async (transaction) => {
        await queryInterface.addColumn('messages', 'client_message_id', {
            type: DataTypes.UUID, allowNull: true,
        }, { transaction });
        await queryInterface.addIndex('messages', ['conversation_id', 'sender_id', 'client_message_id'], {
            unique: true, name: 'messages_sender_client_message_unique', transaction,
        });
    });
};

exports.down = async () => {
    throw new Error('Forward-only chat retry migration; reviewed recovery is required');
};
