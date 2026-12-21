const { DataTypes, QueryTypes } = require('sequelize');

const collegeColumns = {
    aishe_code: { type: DataTypes.TEXT, allowNull: true },
    state_name: { type: DataTypes.TEXT, allowNull: true },
    district_name: { type: DataTypes.TEXT, allowNull: true },
    institution_category: { type: DataTypes.TEXT, allowNull: true },
    directory_source: { type: DataTypes.TEXT, allowNull: true },
    source_survey_year: { type: DataTypes.INTEGER, allowNull: true },
};

exports.up = async ({ context: { queryInterface, sequelize } }) => {
    await sequelize.transaction(async (transaction) => {
        for (const [name, definition] of Object.entries(collegeColumns)) {
            await queryInterface.addColumn('colleges', name, definition, { transaction });
        }
        await queryInterface.addColumn('email_verifications', 'college_id', {
            type: DataTypes.UUID, allowNull: true,
            references: { model: 'colleges', key: 'id' }, onDelete: 'RESTRICT',
        }, { transaction });

        const nameConstraints = await sequelize.query(`SELECT con.conname AS name
            FROM pg_constraint con JOIN pg_class tbl ON tbl.oid=con.conrelid
            JOIN pg_namespace ns ON ns.oid=tbl.relnamespace
            WHERE ns.nspname=current_schema() AND tbl.relname='colleges'
              AND con.contype='u' AND pg_get_constraintdef(con.oid)='UNIQUE (name)'`,
        { type: QueryTypes.SELECT, transaction });
        if (!nameConstraints.length) throw new Error('Expected colleges.name uniqueness was not found');
        for (const { name } of nameConstraints) {
            await queryInterface.removeConstraint('colleges', name, { transaction });
        }

        await sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm', { transaction });
        await sequelize.query('CREATE UNIQUE INDEX colleges_aishe_code_unique ON colleges (aishe_code)', { transaction });
        await sequelize.query('CREATE INDEX colleges_directory_name_id ON colleges (name, id)', { transaction });
        for (const column of ['name', 'state_name', 'district_name']) {
            await sequelize.query(`CREATE INDEX colleges_${column}_trgm ON colleges USING gin (${column} gin_trgm_ops)`,
                { transaction });
        }
    });
};

exports.down = async () => {
    throw new Error('Forward-only college directory migration; reviewed recovery is required');
};

exports.collegeColumns = collegeColumns;
