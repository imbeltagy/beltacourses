import { useState } from "react";

/**
 * Tells the changes typed in the editor from the ones that come from outside, such as a form reset or another
 * lecture. Only the second kind starts the editor again (`revision`), because that moves the cursor and clears undo.
 */
export function useEditorValue(
  value: string,
  onChange: (value: string) => void,
) {
  const [state, setState] = useState({
    prop: value,
    latest: value,
    initial: value,
    revision: 0,
  });

  if (value !== state.prop) {
    setState(
      value === state.latest
        ? { ...state, prop: value }
        : {
            prop: value,
            latest: value,
            initial: value,
            revision: state.revision + 1,
          },
    );
  }

  return {
    revision: state.revision,
    initialValue: state.initial,
    change(next: string) {
      setState((current) => ({ ...current, latest: next }));
      onChange(next);
    },
    /** Starts the formatted editor from the current text. */
    restart() {
      setState((current) => ({
        ...current,
        initial: current.latest,
        revision: current.revision + 1,
      }));
    },
  };
}
