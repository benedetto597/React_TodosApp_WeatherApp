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

const PORTFOLIO_URL = 'https://github.com/benedetto597';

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

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    SubmitHandler();
  };

  return (
    <div className={styles.page}>
      <header className="dk-plate">
        <div className="dk-wrap">
          <div className="dk-plate__top">
            <a className="dk-plate__owner" href={PORTFOLIO_URL}>
              Edgar Benedetto’s portfolio
            </a>
            <a className="dk-plate__source" href={GITHUB_REPO_URL}>
              View source on GitHub
            </a>
          </div>
          <div className="dk-plate__grid">
            <div>
              <h1 className="dk-plate__name">Todos</h1>
              <p className="dk-plate__summary">
                A full-stack task list: React and Redux on the front end, a
                NestJS + TypeORM API backed by PostgreSQL, deployed as one
                serverless app.
              </p>
            </div>
            <dl className="dk-plate__specs">
              <dt>Stack</dt>
              <dd className="dk-chips">
                <span className="dk-chip">React</span>
                <span className="dk-chip">Redux Toolkit</span>
                <span className="dk-chip">NestJS</span>
                <span className="dk-chip">TypeORM</span>
                <span className="dk-chip">PostgreSQL</span>
              </dd>
              <dt>Data</dt>
              <dd>
                Public demo: data is shared and resets periodically. Don&apos;t
                enter personal information.
              </dd>
              <dt>Source</dt>
              <dd>
                <a href={GITHUB_REPO_URL}>
                  benedetto597/React_TodosApp_WeatherApp
                </a>
              </dd>
            </dl>
          </div>
        </div>
      </header>

      <main className={`dk-wrap ${styles.main}`}>
        {apiError && (
          <div className={styles.apiError} role="alert">
            <span className={styles.apiErrorText}>{apiError}</span>
            <div className={styles.apiErrorActions}>
              <button
                type="button"
                className={`dk-btn ${styles.rowBtn}`}
                onClick={() => dispatch(fetchTodos())}
              >
                Retry
              </button>
              <button
                type="button"
                className={`dk-btn dk-btn--ghost ${styles.rowBtn} ${styles.dismissBtn}`}
                onClick={() => dispatch(clearApiError())}
                aria-label="Dismiss error"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className={styles.board}>
          <section
            className={`dk-panel ${styles.formPanel}`}
            aria-labelledby="new-task-heading"
          >
            <h2 id="new-task-heading" className={styles.panelTitle}>
              New task
            </h2>
            <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
              <div className="dk-field">
                <label htmlFor="new-task-title">Title</label>
                <TitleInput
                  id="new-task-title"
                  value={title}
                  onChange={ChangeHandlerTitle}
                  error={error}
                />
              </div>

              <div className="dk-field">
                <label htmlFor="new-task-description">Description</label>
                <DescriptionInput
                  id="new-task-description"
                  value={description}
                  onChange={ChangeHandlerDesc}
                  rows={3}
                />
              </div>

              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={completed}
                  onChange={(e) => setCompleted(e.target.checked)}
                />
                <span>Mark as completed</span>
              </label>

              <div className={styles.formActions}>
                <button
                  type="submit"
                  className={`dk-btn dk-btn--primary ${styles.submitButton}`}
                  disabled={submitting}
                >
                  {submitting ? 'Adding...' : 'Add task'}
                </button>
              </div>
            </form>
          </section>

          <section
            className={`dk-panel ${styles.listPanel}`}
            aria-labelledby="tasks-heading"
          >
            <div className={styles.listHeader}>
              <h2 id="tasks-heading" className={styles.panelTitle}>
                Tasks{' '}
                <span className={`dk-num ${styles.taskCount}`}>
                  ({todos.length})
                </span>
              </h2>
            </div>

            {status === 'loading' ? (
              <div className={styles.statusMessage} role="status">
                Loading tasks...
              </div>
            ) : todos.length === 0 ? (
              <div className={styles.statusMessage}>
                No tasks yet. Add one with the form.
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
          </section>
        </div>
      </main>

      <footer className="dk-footer">
        <div className="dk-wrap">
          Built by <a href={PORTFOLIO_URL}>Edgar Benedetto</a>.
        </div>
      </footer>
    </div>
  );
}
