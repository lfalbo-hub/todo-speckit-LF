/**
 * List model (`lists` table)
 * Spec: features/feature-2-todo-list-management.md
 */
const listModel = (sequelize, Sequelize) => {
  const List = sequelize.define("list", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: Sequelize.STRING(100),
      allowNull: false,
    },
    userId: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
  });

  return List;
};

export default listModel;
