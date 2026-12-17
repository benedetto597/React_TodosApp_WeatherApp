import * as React from 'react';
import styles from '../styles/TodoList.module.css';

interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

const TextArea = ({
  error,
  className,
  placeholder = 'Description',
  ...rest
}: TextAreaProps) => (
  <div className={styles.inputWrapper}>
    <textarea
      placeholder={placeholder}
      {...rest}
      className={
        className
          ? `dk-input ${styles.textarea} ${className}`
          : `dk-input ${styles.textarea}`
      }
    />
    {error && <div className={styles.errorInput}>{error}</div>}
  </div>
);

export default TextArea;
