import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { AppThunk, RootState } from '../app/store';
import { Todo } from '../types/todo';

const API_BASE_URL = (import.meta.env.REACT_APP_API_URL || '/api').replace(
  /\/+$/,
  ''
);

export interface TodoListState {
  todos: Todo[];
  status: 'idle' | 'loading' | 'failed';
  error: string | null;
}

const initialState: TodoListState = {
  todos: [],
  status: 'idle',
  error: null,
};

function extractErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string | string[] }
      | undefined;
    const message = data?.message;
    if (Array.isArray(message) && message.length > 0) {
      return message.join(', ');
    }
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  }
  return fallback;
}

export const todolistSlice = createSlice({
  name: 'todolist',
  initialState,
  reducers: {
    setTodos: (state, action: PayloadAction<Todo[]>) => {
      state.todos = action.payload;
    },
    addTodo: (state, action: PayloadAction<Todo>) => {
      state.todos.push(action.payload);
    },
    removeTodo: (state, action: PayloadAction<Todo>) => {
      state.todos = state.todos.filter((todo) => todo.id !== action.payload.id);
    },
    updateTodo: (state, action: PayloadAction<Todo>) => {
      const todo = action.payload;
      const index = state.todos.findIndex((item) => item.id === todo.id);
      if (index !== -1) {
        state.todos[index] = todo;
      }
    },
    setStatus: (state, action: PayloadAction<'idle' | 'loading' | 'failed'>) => {
      state.status = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

const { setTodos, addTodo, removeTodo, updateTodo, setStatus, setError } =
  todolistSlice.actions;

export const clearApiError = (): AppThunk => (dispatch) => {
  dispatch(setError(null));
};

export const add =
  (todo: Partial<Todo>): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      dispatch(setError(null));
      const response = await axios.post<Todo>(`${API_BASE_URL}/todos`, {
        title: todo.title,
        description: todo.description,
        completed: Boolean(todo.completed),
      });
      dispatch(addTodo(response.data));
      return true;
    } catch (err) {
      dispatch(
        setError(
          extractErrorMessage(err, 'Could not add task. Please try again.')
        )
      );
      return false;
    }
  };

export const remove =
  (todo: Todo): AppThunk =>
  async (dispatch) => {
    try {
      dispatch(setError(null));
      await axios.delete(`${API_BASE_URL}/todos/${todo.id}`);
      dispatch(removeTodo(todo));
    } catch (err) {
      dispatch(
        setError(
          extractErrorMessage(err, 'Could not delete task. Please try again.')
        )
      );
    }
  };

export const update =
  (todo: Todo): AppThunk =>
  async (dispatch) => {
    try {
      dispatch(setError(null));
      const response = await axios.patch<Todo>(`${API_BASE_URL}/todos`, {
        id: todo.id,
        title: todo.title,
        description: todo.description,
        completed: todo.completed,
      });
      dispatch(updateTodo(response.data));
    } catch (err) {
      dispatch(
        setError(
          extractErrorMessage(err, 'Could not update task. Please try again.')
        )
      );
    }
  };

export const fetchTodos = (): AppThunk => async (dispatch) => {
  dispatch(setStatus('loading'));
  dispatch(setError(null));
  try {
    const response = await axios.get<Todo[]>(`${API_BASE_URL}/todos`);
    dispatch(setTodos(Array.isArray(response.data) ? response.data : []));
    dispatch(setStatus('idle'));
  } catch (err) {
    dispatch(setStatus('failed'));
    dispatch(
      setError(
        extractErrorMessage(
          err,
          'Could not load tasks. The server may be waking up—please retry.'
        )
      )
    );
  }
};

export const get = (state: RootState) => state.todoList.todos;
export const selectStatus = (state: RootState) => state.todoList.status;
export const selectError = (state: RootState) => state.todoList.error;

export default todolistSlice.reducer;
