import React, { useEffect, useState } from 'react';
import { useAppDispatch } from '../app/hooks';
import { Todo } from '../types/todo';
import { remove, update } from '../utils/todoListAPI';
import styles from '../styles/TodoList.module.css';
import TitleInput from './TitleInput';
import DescriptionInput from './DescriptionInput';

type Props = {
  todo: Todo;
};

export function Task({ todo }: Props) {
  const [title, setTitle] = useState(todo.title || '');
  const [description, setDescription] = useState(todo.description || '');
  const [completed, setCompleted] = useState(Boolean(todo.completed));
  const [error, setError] = useState(todo.error || '');
  const dispatch = useAppDispatch();

  useEffect(() => {
    setTitle(todo.title || '');
    setDescription(todo.description || '');
    setCompleted(Boolean(todo.completed));
  }, [todo.title, todo.description, todo.completed]);

  const ChangeHandlerTitle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setTitle(e.target.value);
  };

  const ChangeHandlerDesc = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setError('');
    setDescription(e.target.value);
  };

  const SubmitHandler = () => {
    if (
      title.length < 4 ||
      title.length > 50 ||
      description.length < 4 ||
      description.length > 255
    ) {
      setError('Title (4-50) and description (4-255) chars required');
      return;
    }
    dispatch(
      update({
        id: todo.id,
        title,
        description,
        completed,
      })
    );
  };

  return (
    <div className={styles.task}>
      <div className={styles.taskGrid}>
        <div className={styles.column}>
          <div className={styles.fieldRow}>
            <TitleInput
              value={title}
              onChange={ChangeHandlerTitle}
              error={error}
            />
          </div>
          <div className={styles.actionsRow}>
            <label className={styles.checkboxLabel}>
              <span className={styles.h3}>Completed</span>
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
              />
            </label>
            <div className={styles.buttonGroup}>
              <button
                type="button"
                className={styles.button}
                onClick={SubmitHandler}
                aria-label="Save task"
              >
                ✔
              </button>
              <button
                type="button"
                className={styles.button}
                onClick={() => dispatch(remove(todo))}
                aria-label="Delete task"
              >
                ✖
              </button>
            </div>
          </div>
        </div>
        <div className={styles.fieldRow}>
          <DescriptionInput
            value={description}
            onChange={ChangeHandlerDesc}
          />
        </div>
      </div>
      <div className={styles.hr} />
    </div>
  );
}
