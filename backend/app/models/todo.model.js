/**
 * Todo model (`todos` table)
 * Spec: features/feature-3-todo-list-item-management.md
 */
const todoModel = (sequelize, Sequelize) => {
  const Todo = sequelize.define("todo", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    listId: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "lists",
        key: "id",
      },
    },
    title: {
      type: Sequelize.STRING(255),
      allowNull: false,
    },
    completed: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    dueDate: {
      type: Sequelize.DATEONLY,
      allowNull: true,
      defaultValue: null,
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

  return Todo;
};

export default todoModel;
