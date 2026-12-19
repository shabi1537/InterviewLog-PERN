const { DataTypes, Sequelize } = require('sequelize');

const id = () => ({ type: DataTypes.UUID, primaryKey: true });
const timestamps = () => ({
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
});
const reference = (table, { nullable = false, onDelete = 'NO ACTION' } = {}) => ({
    type: DataTypes.UUID,
    allowNull: nullable,
    references: { model: table, key: 'id' },
    onDelete,
    onUpdate: 'CASCADE',
});

// This file is a historical snapshot. Do not generate it from mutable application models.
const schema = [
    {
        table: 'colleges',
        columns: {
            id: id(),
            name: { type: DataTypes.TEXT, allowNull: false, unique: true },
            ...timestamps(),
        },
    },
    {
        table: 'users',
        columns: {
            id: id(),
            full_name: { type: DataTypes.TEXT, allowNull: false },
            email: { type: DataTypes.TEXT, allowNull: false, unique: true },
            password: { type: DataTypes.TEXT, allowNull: false },
            start_date: { type: DataTypes.STRING, allowNull: false },
            end_date: { type: DataTypes.STRING, allowNull: false },
            branch: { type: DataTypes.TEXT, allowNull: false },
            stream: { type: DataTypes.TEXT, allowNull: false },
            role: { type: DataTypes.ENUM('USER', 'ADMIN'), allowNull: false, defaultValue: 'USER' },
            college_id: reference('colleges', { onDelete: 'CASCADE' }),
            refresh_token: { type: DataTypes.TEXT, allowNull: true },
            is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
            avatar_type: { type: DataTypes.ENUM('PRESET'), allowNull: false, defaultValue: 'PRESET' },
            avatar_key: { type: DataTypes.STRING, allowNull: false, defaultValue: 'default' },
            ...timestamps(),
        },
    },
    {
        table: 'interviews',
        columns: {
            id: id(),
            created_at: { type: DataTypes.DATE(6), allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(6)') },
            updated_at: { type: DataTypes.DATE(6), allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(6)') },
            title: { type: DataTypes.TEXT, allowNull: false },
            company_name: { type: DataTypes.TEXT, allowNull: false },
            role: { type: DataTypes.TEXT, allowNull: false },
            difficulty: { type: DataTypes.ENUM('easy', 'medium', 'hard'), defaultValue: 'medium' },
            job_type: { type: DataTypes.ENUM(
                'oncampus(internship)', 'oncampus(internship + fulltime)',
                'offcampus(internship)', 'offcampus(internship + fulltime)',
            ), allowNull: false },
            interview_date: { type: DataTypes.DATEONLY, allowNull: false },
            description: { type: DataTypes.TEXT, allowNull: false },
            user_id: reference('users', { onDelete: 'CASCADE' }),
            status: { type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'PENDING' },
            rejection_reason: { type: DataTypes.ENUM('Spam', 'Fake', 'Abusive'), allowNull: true },
            college_id: reference('colleges', { onDelete: 'CASCADE' }),
        },
    },
    {
        table: 'friendships',
        columns: {
            id: id(),
            user_one: reference('users', { onDelete: 'CASCADE' }),
            user_two: reference('users', { onDelete: 'CASCADE' }),
            sender_id: reference('users'),
            receiver_id: reference('users'),
            status: { type: DataTypes.ENUM('PENDING', 'ACCEPTED', 'BLOCKED'), allowNull: false },
            blocked_by: { type: DataTypes.UUID, allowNull: true },
            ...timestamps(),
        },
        indexes: [{ name: 'friendships_user_one_user_two', fields: ['user_one', 'user_two'], unique: true }],
    },
    {
        table: 'conversations',
        columns: {
            id: id(),
            user_one_id: reference('users'),
            user_two_id: reference('users'),
            last_message_text: { type: DataTypes.TEXT, allowNull: true },
            last_message_at: { type: DataTypes.DATE, allowNull: true },
            user_one_unread: { type: DataTypes.INTEGER, defaultValue: 0 },
            user_two_unread: { type: DataTypes.INTEGER, defaultValue: 0 },
            is_deleted: { type: DataTypes.BOOLEAN, defaultValue: false },
            ...timestamps(),
        },
        indexes: [
            { name: 'conversations_user_one_id_user_two_id', fields: ['user_one_id', 'user_two_id'], unique: true },
            { name: 'conversations_last_message_at', fields: ['last_message_at'] },
        ],
    },
    {
        table: 'messages',
        columns: {
            id: id(),
            conversation_id: reference('conversations', { onDelete: 'CASCADE' }),
            sender_id: reference('users'),
            content: { type: DataTypes.TEXT, allowNull: false },
            status: { type: DataTypes.ENUM('SENT', 'DELIVERED', 'SEEN'), defaultValue: 'SENT' },
            is_deleted: { type: DataTypes.BOOLEAN, defaultValue: false },
            ...timestamps(),
        },
        indexes: [
            { name: 'messages_conversation_id', fields: ['conversation_id'] },
            { name: 'messages_sender_id', fields: ['sender_id'] },
            { name: 'messages_created_at', fields: ['created_at'] },
        ],
    },
    {
        table: 'email_verifications',
        columns: {
            id: id(),
            full_name: { type: DataTypes.TEXT, allowNull: false },
            email: { type: DataTypes.TEXT, allowNull: false, unique: true },
            password: { type: DataTypes.TEXT, allowNull: false },
            start_date: { type: DataTypes.STRING, allowNull: false },
            end_date: { type: DataTypes.STRING, allowNull: false },
            branch: { type: DataTypes.TEXT, allowNull: false },
            stream: { type: DataTypes.TEXT, allowNull: false },
            college_name: { type: DataTypes.TEXT, allowNull: false },
            avatar_key: { type: DataTypes.TEXT, allowNull: false },
            token: { type: DataTypes.TEXT, allowNull: false, unique: true },
            expires_at: { type: DataTypes.DATE, allowNull: false },
            ...timestamps(),
        },
    },
    {
        table: 'password_resets',
        columns: {
            id: id(),
            email: { type: DataTypes.TEXT, allowNull: false },
            token: { type: DataTypes.TEXT, allowNull: false, unique: true },
            expires_at: { type: DataTypes.DATE, allowNull: false },
            ...timestamps(),
        },
    },
];

const applicationTables = schema.map(({ table }) => table);

function normalizeTableName(table) {
    return typeof table === 'string' ? table : table.tableName || table.name;
}

async function assertFreshSchema(queryInterface, options = {}) {
    const found = (await queryInterface.showAllTables(options)).map(normalizeTableName);
    const conflicts = applicationTables.filter((table) => found.includes(table));
    if (conflicts.length) {
        throw new Error(`Initial migration refused: application tables already exist (${conflicts.join(', ')}). Verify and plan schema adoption first.`);
    }
}

async function up({ context: { queryInterface, sequelize } }) {
    await sequelize.transaction(async (transaction) => {
        await assertFreshSchema(queryInterface, { transaction });
        for (const { table, columns, indexes = [] } of schema) {
            await queryInterface.createTable(table, columns, { transaction });
            for (const { name, fields, unique = false } of indexes) {
                await queryInterface.addIndex(table, fields, { name, unique, transaction });
            }
        }
    });
}

async function down() {
    throw new Error('Initial-schema rollback is disabled: it would delete application tables and records.');
}

module.exports = { up, down, schema, applicationTables, assertFreshSchema };
