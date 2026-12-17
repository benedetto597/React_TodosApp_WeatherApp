import React from 'react';
import { TodoList } from './pages/TodoList';
import './App.css';
import ErrorBoundary from './components/Errors';

function App() {
  return (
    <div className="App">
      <ErrorBoundary>
        <TodoList />
      </ErrorBoundary>
    </div>
  );
}

export default App;
