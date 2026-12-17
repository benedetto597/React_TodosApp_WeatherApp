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
    <div className={styles.taskRow}>
      <label className={styles.taskCheckboxLabel}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={completed}
          onChange={(e) => setCompleted(e.target.checked)}
        />
        <span className="dk-visually-hidden">Completed</span>
      </label>

      <div className={styles.taskContent}>
        <TitleInput
          value={title}
          onChange={ChangeHandlerTitle}
          error={error}
          aria-label="Task title"
          className={`${styles.taskTitleInput} ${
            completed ? styles.taskTitleCompleted : ''
          }`}
        />
        <DescriptionInput
          value={description}
          onChange={ChangeHandlerDesc}
          aria-label="Task description"
          rows={2}
          className={styles.taskDescInput}
        />
      </div>

      <div className={styles.taskActions}>
        <button
          type="button"
          className={`dk-btn ${styles.rowBtn}`}
          onClick={SubmitHandler}
          aria-label="Save task"
        >
          Save
        </button>
        <button
          type="button"
          className={`dk-btn dk-btn--ghost ${styles.rowBtn} ${styles.deleteBtn}`}
          onClick={() => dispatch(remove(todo))}
          aria-label="Delete task"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
