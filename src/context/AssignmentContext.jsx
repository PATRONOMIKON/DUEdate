import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const AssignmentContext = createContext(null);

const starterAssignments = [
  { id: 'sample-1', title: 'Research Paper', course: 'Biology', description: 'Research cell structures', dueDate: '2026-11-20', priority: 'High', status: 'In Progress' },
  { id: 'sample-2', title: 'Chapter 5 Exercises', course: 'Mathematics', description: 'Complete exercises 1-15', dueDate: '2026-11-22', priority: 'Medium', status: 'Not Started' },
  { id: 'sample-3', title: 'History Presentation', course: 'History', description: 'Prepare presentation slides', dueDate: '2026-11-25', priority: 'Low', status: 'In Progress' },
];

export function AssignmentProvider({ children }) {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState(starterAssignments);
  const [loadedUserId, setLoadedUserId] = useState(null);

  useEffect(() => {
    if (!user) {
      setAssignments(starterAssignments);
      setLoadedUserId(null);
      return;
    }
    const key = `duedate.assignments.${user.id}`;
    try {
      const saved = localStorage.getItem(key);
      const parsed = saved ? JSON.parse(saved) : null;
      setAssignments(Array.isArray(parsed) ? parsed : starterAssignments);
    } catch {
      setAssignments(starterAssignments);
    }
    setLoadedUserId(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (!user || loadedUserId !== user.id) return;
    try {
      localStorage.setItem(`duedate.assignments.${user.id}`, JSON.stringify(assignments));
    } catch {
      // The application remains usable if browser storage is unavailable.
    }
  }, [assignments, loadedUserId, user]);

  const addAssignment = (assignment) => {
    const newAssignment = { ...assignment, id: crypto.randomUUID() };
    setAssignments((previous) => [...previous, newAssignment]);
  };

  const updateAssignment = (id, updatedData) => {
    setAssignments((previous) => previous.map((assignment) => assignment.id === id ? { ...assignment, ...updatedData } : assignment));
  };

  const deleteAssignment = (id) => {
    setAssignments((previous) => previous.filter((assignment) => assignment.id !== id));
  };

  return (
    <AssignmentContext.Provider value={{ assignments, addAssignment, updateAssignment, deleteAssignment }}>
      {children}
    </AssignmentContext.Provider>
  );
}

export function useAssignments() {
  const context = useContext(AssignmentContext);
  if (!context) throw new Error('useAssignments must be used inside AssignmentProvider.');
  return context;
}
