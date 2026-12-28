import { useContext } from 'react';
import { SubjectsContext } from '@/context/SubjectContext';

export function useSubjects() {
  const ctx = useContext(SubjectsContext);
  if (!ctx) {
    throw new Error('useSubjects must be used inside SubjectsProvider');
  }
  return ctx;
}
