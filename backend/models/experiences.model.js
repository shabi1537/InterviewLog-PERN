const { Model, DataTypes, Sequelize } = require('sequelize')

class Interview extends Model {

    static initModel(sequelize) {

        Interview.init(
            {
                id: {
                    type: DataTypes.UUID,
                    defaultValue: DataTypes.UUIDV4,
                    primaryKey: true,
                },
                
                //added for cursor bases pagination
                createdAt: {
                    type: DataTypes.DATE(6),
                    allowNull: false,
                    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(6)'),
                    field: 'created_at',
                },

                updatedAt: {
                    type: DataTypes.DATE(6),
                    allowNull: false,
                    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(6)'),
                    field: 'updated_at',
                },

                title: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                company_name: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                role: {
                    type: DataTypes.TEXT,
                    allowNull: false,

                },
                difficulty: {
                    type: DataTypes.ENUM('easy', 'medium', 'hard'),
                    defaultValue: 'medium',
                },
                job_type: {
                    type: DataTypes.ENUM('oncampus(internship)', 'oncampus(internship + fulltime)', 'offcampus(internship)', 'offcampus(internship + fulltime)'),
                    allowNull: false,
                },
                interview_date: {
                    type: DataTypes.DATEONLY,
                    allowNull: false,
                },
                description: {
                    type: DataTypes.TEXT,
                    allowNull: false,
                },
                resume_public_id: {
                    type: DataTypes.TEXT,
                    allowNull: true,
                },
                resume_filename: {
                    type: DataTypes.STRING(255),
                    allowNull: true,
                },
                resume_size_bytes: {
                    type: DataTypes.INTEGER,
                    allowNull: true,
                },
                user_id: {
                    type: DataTypes.UUID,
                    allowNull: false,
                    references: {
                        model: 'users',
                        key: 'id',
                    },
                    onDelete: 'CASCADE',
                },
                status: {
                    type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"),
                    allowNull: false,
                    defaultValue: "PENDING",
                },
                rejection_reason: {
                    type: DataTypes.ENUM('Spam', 'Fake', 'Abusive'),
                    allowNull: true,
                },
                college_id: {
                    type: DataTypes.UUID,
                    allowNull: false,
                    references: {
                        model: 'colleges',
                        key: 'id',
                    },
                    onDelete: 'CASCADE',

                },
            },
            {
                sequelize,
                modelName: 'Interview',
                tableName: 'interviews',
                timestamps: true,
                underscored: true,
            }
        )

        return Interview
    }

    static associate(models) {

        Interview.belongsTo(models.User, {
            foreignKey: 'user_id',
            as: 'user',
        })

        Interview.belongsTo(models.College, {
            foreignKey: "college_id",
            as: "college",
        })
    }
}

module.exports = Interview
