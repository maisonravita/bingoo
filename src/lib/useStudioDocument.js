import { useReducer, useCallback } from "react";
import { createStudioDocument, applyStudioCommands, restoreStudioVersion } from "./studioCommands.js";

export function studioReducer(state, action) {
  try {
    const current = state.document;
    if (action.type === "execute") {
      const document = applyStudioCommands(current, action.commands, action.expectedRevision);
      return { document, past: [...state.past, current].slice(-100), future: [], error: null };
    }
    if (action.type === "undo" && state.past.length) {
      const previous = state.past.at(-1);
      return { document: restoreStudioVersion(current, previous, current.revision), past: state.past.slice(0,-1), future: [...state.future,current], error: null };
    }
    if (action.type === "redo" && state.future.length) {
      const previous = state.future.at(-1);
      return { document: restoreStudioVersion(current, previous, current.revision), past: [...state.past,current].slice(-100), future: state.future.slice(0,-1), error: null };
    }
    return state;
  } catch (error) {
    return { ...state, error: error.message };
  }
}

// Local editor state only. Mount with a project-specific key.
// Server persistence and access checks must be implemented separately.
export function useStudioDocument(projectId) {
  const [state, dispatch] = useReducer(studioReducer, projectId, id => ({ document: createStudioDocument(id), past: [], future: [], error: null }));
  const execute = useCallback((commands, expectedRevision) => dispatch({type:"execute",commands,expectedRevision}), []);
  const undo = useCallback(() => dispatch({type:"undo"}), []);
  const redo = useCallback(() => dispatch({type:"redo"}), []);
  return { document: state.document, error: state.error, canUndo: !!state.past.length, canRedo: !!state.future.length, execute, undo, redo };
}
