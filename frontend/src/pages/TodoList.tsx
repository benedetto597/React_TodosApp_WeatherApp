import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  add,
  clearApiError,
  fetchTodos,
  get,
  selectError,
  selectStatus,
} from '../utils/todoListAPI';
import styles from '../styles/TodoList.module.css';
import { Task } from '../components/Task';
import TitleInput from '../components/TitleInput';
import DescriptionInput from '../components/DescriptionInput';

const GITHUB_REPO_URL =
  'https://github.com/benedetto597/React_TodosApp_WeatherApp';

export function TodoList() {
  const dispatch = useAppDispatch();
  const todos = useAppSelector(get);
  const status = useAppSelector(selectStatus);
  const apiError = useAppSelector(selectError);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchTodos());
  }, [dispatch]);

  const ChangeHandlerTitle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setTitle(e.target.value);
  };

  const ChangeHandlerDesc = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setError('');
    setDescription(e.target.value);
  };

  const ResetFields = () => {
    setTitle('');
    setDescription('');
    setCompleted(false);
  };

  const AllFieldsFilled = () => {
    return (
      title.length >= 4 &&
      title.length <= 50 &&
      description.length >= 4 &&
      description.length <= 255
    );
  };

  const SubmitHandler = async () => {
    if (!AllFieldsFilled()) {
      setError('Title (4-50 chars) and description (4-255 chars) are required');
      return;
    }
    setSubmitting(true);
    const created = await dispatch(
      add({
        title,
        description,
        completed,
      })
    );
    setSubmitting(false);
    if (created) {
      ResetFields();
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.notice} role="note">
        <span>
          Public demo: data is shared, resets periodically. Don&apos;t enter
          personal information.
        </span>{' '}
        <a
          className={styles.repoLink}
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub Repository
        </a>
      </div>

      {apiError && (
        <div className={styles.apiError} role="alert">
          <span>{apiError}</span>
          <div className={styles.apiErrorActions}>
            <button
              type="button"
              className={styles.smallButton}
              onClick={() => dispatch(fetchTodos())}
            >
              Retry
            </button>
            <button
              type="button"
              className={styles.smallButton}
              onClick={() => dispatch(clearApiError())}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className={styles.board}>
        <div className={styles.contaiter}>
          <h2 className={styles.h2}>New Task</h2>
          <div className={styles.fieldRow}>
            <TitleInput
              value={title}
              onChange={ChangeHandlerTitle}
              error={error}
            />
          </div>
          <div className={styles.fieldRow}>
            <DescriptionInput
              value={description}
              onChange={ChangeHandlerDesc}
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
            <div className={styles.addGroup}>
              <span className={styles.h3}>Add Task</span>
              <button
                type="button"
                className={styles.button}
                onClick={SubmitHandler}
                disabled={submitting}
                aria-label="Add task"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className={styles.wrapper}>
          {status === 'loading' ? (
            <div className={styles.statusMessage} role="status">
              Loading tasks...
            </div>
          ) : todos.length === 0 ? (
            <div className={styles.statusMessage}>
              No tasks yet. Add your first task on the left.
            </div>
          ) : (
            <ul className={styles.taskList}>
              {todos.map((t) => (
                <li key={t.id} className={styles.taskListItem}>
                  <Task todo={t} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
