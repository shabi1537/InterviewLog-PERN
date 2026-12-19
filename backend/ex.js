const {Model, DataTypes, UUIDV4} = require('sequelize')

class User extends Model{

    static initModel(sequelize){

        User.init({
            id:{
                type: DataTypes.UUID,
                primaryKey: true,
                defaultValue: UUIDV4,
            },
            name:{
                type: DataTypes.TEXT,
                allowNull: false
            },
            email: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            password: {
                type: DataTypes.TEXT,
                allowNull: false,
            }

        }, {
            sequelize,
            modelName: User,
            tableName: 'users',
            underscored: true,
            timestamps: true,
        })

        return User
    }
}