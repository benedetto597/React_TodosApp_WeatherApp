import * as React from 'react';
import styles from '../styles/TodoList.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

const Input = ({
  error,
  className,
  placeholder = 'Title',
  ...rest
}: InputProps) => (
  <div className={styles.inputWrapper}>
    <input
      placeholder={placeholder}
      {...rest}
      className={className ? `dk-input ${className}` : 'dk-input'}
    />
    {error && <div className={styles.errorInput}>{error}</div>}
  </div>
);

export default Input;
