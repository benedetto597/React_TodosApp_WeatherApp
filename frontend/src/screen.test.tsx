// Fija lo que hace la pantalla. Se escribió contra Create React App y debe seguir
// pasando sin cambios con Vite. No usa jest.mock: sustituye el adaptador de axios.
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import axios from 'axios';
import App from './App';
import { store } from './app/store';
import { todolistSlice } from './utils/todoListAPI';

type Call = { method: string; url: string; body: any };
type Reply = { status?: number; data?: unknown };

let calls: Call[] = [];
let replies: Record<string, Reply[]> = {};

const task = (id: string, title: string, completed = false) => ({
  id,
  title,
  description: `About ${title}`,
  completed,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

function reply(route: string, ...queue: Reply[]) {
  replies[route] = queue;
}

const originalAdapter = axios.defaults.adapter;

beforeEach(() => {
  // El store es único: se vacía para que una prueba no herede tareas de otra.
  store.dispatch(todolistSlice.actions.setTodos([]));
  calls = [];
  replies = {};
  axios.defaults.adapter = async (config: any) => {
    const method = String(config.method).toUpperCase();
    const url = String(config.url);
    calls.push({
      method,
      url,
      body: config.data ? JSON.parse(config.data) : undefined,
    });
    const queue = replies[`${method} ${url}`];
    if (!queue) {
      throw new Error(`Unexpected request ${method} ${url}`);
    }
    const next = queue.length > 1 ? queue.shift()! : queue[0];
    const response = {
      data: next.data,
      status: next.status ?? 200,
      statusText: '',
      headers: {},
      config,
      request: {},
    };
    if (response.status >= 400) {
      throw Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        config,
        response,
      });
    }
    return response;
  };
});

afterEach(() => {
  cleanup();
  axios.defaults.adapter = originalAdapter;
});

const open = () =>
  render(
    <Provider store={store}>
      <App />
    </Provider>
  );

const newTitle = () => screen.getByLabelText('Title') as HTMLInputElement;
const newDescription = () =>
  screen.getByLabelText('Description') as HTMLTextAreaElement;
const addButton = () => screen.getByRole('button', { name: 'Add task' });
const type = (element: Element, value: string) =>
  fireEvent.change(element, { target: { value } });
const writes = () => calls.filter((c) => c.method !== 'GET');

test('muestra la cabecera, el aviso de demo y los enlaces', async () => {
  reply('GET /api/todos', { data: [] });
  open();
  await screen.findByText('No tasks yet. Add one with the form.');

  expect(document.querySelector('h1')!.textContent).toBe('Todos');
  expect(screen.getByText(/Public demo: data is shared/)).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'View source on GitHub' })
      .getAttribute('href')
  ).toBe('https://github.com/benedetto597/React_TodosApp_WeatherApp');
  expect(
    screen
      .getByRole('link', {
        name: 'benedetto597/React_TodosApp_WeatherApp',
      })
      .getAttribute('href')
  ).toBe('https://github.com/benedetto597/React_TodosApp_WeatherApp');
});

test('carga y lista las tareas', async () => {
  reply('GET /api/todos', {
    data: [task('a', 'First task'), task('b', 'Second task', true)],
  });
  open();
  expect(screen.getByRole('status').textContent).toBe('Loading tasks...');
  await screen.findByDisplayValue('First task');

  expect(screen.getByDisplayValue('Second task')).toBeTruthy();
  expect(screen.getByDisplayValue('About First task')).toBeTruthy();
  expect(screen.getByText('(2)')).toBeTruthy();
  const boxes = screen.getAllByLabelText('Completed') as HTMLInputElement[];
  expect(boxes.map((box) => box.checked)).toEqual([false, true]);
});

test('ante un fallo de carga permite reintentar', async () => {
  reply(
    'GET /api/todos',
    { status: 500, data: {} },
    { data: [task('a', 'First task')] }
  );
  open();
  await screen.findByText(/Could not load tasks/);

  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByDisplayValue('First task');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('el aviso de error del servidor se puede descartar', async () => {
  reply('GET /api/todos', { status: 503, data: { message: 'Asleep' } });
  open();
  await screen.findByText('Asleep');

  fireEvent.click(screen.getByRole('button', { name: 'Dismiss error' }));
  await screen.findByText('No tasks yet. Add one with the form.');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('no envía un formulario incompleto', async () => {
  reply('GET /api/todos', { data: [] });
  open();
  await screen.findByText('No tasks yet. Add one with the form.');

  type(newTitle(), 'abc');
  type(newDescription(), 'A long enough description');
  fireEvent.click(addButton());

  await screen.findByText(
    'Title (4-50 chars) and description (4-255 chars) are required'
  );
  expect(writes()).toEqual([]);
});

test('valida cada campo al perder el foco', async () => {
  reply('GET /api/todos', { data: [] });
  open();
  await screen.findByText('No tasks yet. Add one with the form.');

  fireEvent.focusOut(newTitle());
  await screen.findByText('Required');
  type(newTitle(), 'abc');
  fireEvent.focusOut(newTitle());
  await screen.findByText('Too Short');
  type(newDescription(), 'x'.repeat(256));
  fireEvent.focusOut(newDescription());
  await screen.findByText('Too Long');
});

test('crea una tarea y limpia el formulario', async () => {
  reply('GET /api/todos', { data: [] });
  reply('POST /api/todos', {
    status: 201,
    data: task('n', 'Brand new', true),
  });
  open();
  await screen.findByText('No tasks yet. Add one with the form.');

  type(newTitle(), 'Brand new');
  type(newDescription(), 'About Brand new');
  fireEvent.click(screen.getByLabelText('Mark as completed'));
  fireEvent.click(addButton());

  await screen.findByText('(1)');
  expect(writes()).toEqual([
    {
      method: 'POST',
      url: '/api/todos',
      body: {
        title: 'Brand new',
        description: 'About Brand new',
        completed: true,
      },
    },
  ]);
  await screen.findByRole('button', { name: 'Add task' });
  expect(newTitle().value).toBe('');
  expect(newDescription().value).toBe('');
});

test('si el alta falla muestra los mensajes y conserva lo escrito', async () => {
  reply('GET /api/todos', { data: [] });
  reply('POST /api/todos', {
    status: 400,
    data: { message: ['title is bad', 'description is bad'] },
  });
  open();
  await screen.findByText('No tasks yet. Add one with the form.');

  type(newTitle(), 'Brand new');
  type(newDescription(), 'About Brand new');
  fireEvent.click(addButton());

  await screen.findByText('title is bad, description is bad');
  expect(newTitle().value).toBe('Brand new');
});

test('guarda los cambios de una tarea', async () => {
  reply('GET /api/todos', { data: [task('a', 'First task')] });
  reply('PATCH /api/todos', { data: task('a', 'Renamed task', true) });
  open();
  await screen.findByDisplayValue('First task');

  type(screen.getByLabelText('Task title'), 'Renamed task');
  fireEvent.click(screen.getByLabelText('Completed'));
  fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

  await screen.findByDisplayValue('Renamed task');
  expect(writes()).toEqual([
    {
      method: 'PATCH',
      url: '/api/todos',
      body: {
        id: 'a',
        title: 'Renamed task',
        description: 'About First task',
        completed: true,
      },
    },
  ]);
});

test('no guarda una tarea con datos no válidos', async () => {
  reply('GET /api/todos', { data: [task('a', 'First task')] });
  open();
  await screen.findByDisplayValue('First task');

  type(screen.getByLabelText('Task title'), 'abc');
  fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

  await screen.findByText('Title (4-50) and description (4-255) chars required');
  expect(writes()).toEqual([]);
});

test('borra una tarea', async () => {
  reply('GET /api/todos', { data: [task('a', 'First task')] });
  reply('DELETE /api/todos/a', { data: '' });
  open();
  await screen.findByDisplayValue('First task');

  fireEvent.click(screen.getByRole('button', { name: 'Delete task' }));

  await screen.findByText('No tasks yet. Add one with the form.');
  expect(writes()).toEqual([
    { method: 'DELETE', url: '/api/todos/a', body: undefined },
  ]);
});
