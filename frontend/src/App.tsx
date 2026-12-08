import React from 'react';
import { TodoList } from './pages/TodoList';
import './App.css';
import ErrorBoundary from './components/Errors';

function App() {
  return (
    <div className="App">
      <main className="App-header">
        <ErrorBoundary>
          <TodoList />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
