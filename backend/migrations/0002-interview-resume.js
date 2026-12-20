const { DataTypes } = require('sequelize');

const columns = {
    resume_public_id: { type: DataTypes.TEXT, allowNull: true },
    resume_filename: { type: DataTypes.STRING(255), allowNull: true },
    resume_size_bytes: { type: DataTypes.INTEGER, allowNull: true },
};

exports.up = async ({ context: { queryInterface, sequelize } }) => {
    await sequelize.transaction(async (transaction) => {
        for (const [name, definition] of Object.entries(columns)) {
            await queryInterface.addColumn('interviews', name, definition, { transaction });
        }
    });
};

exports.down = async () => {
    throw new Error('Forward-only interview resume migration; reviewed recovery is required');
};

exports.columns = columns;
