/* The sign hanging from the ceiling: a title, a line and up to two buttons. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

type Choice = [label: string, run: () => void];

export function createSign() {
  const sign = $("sign");

  function buttons(options: Choice[]) {
    const actions = $("actions");
    const hadFocus = actions.contains(document.activeElement);
    actions.replaceChildren(
      ...options.map(([label, run], i) => {
        const button = document.createElement("button");
        button.textContent = label;
        button.className = i === 0 ? "go" : "";
        button.onclick = run;
        return button;
      }),
    );
    // Keeps the keyboard where it was, on the safe choice, without grabbing it from elsewhere.
    if (hadFocus) actions.querySelector("button")?.focus();
  }

  return {
    /** Sets what the sign says. It stays wherever it is, hung or not. */
    write(title: string, line: string, ...options: Choice[]) {
      $("title").textContent = title;
      $("line").textContent = line;
      document.title = title;
      buttons(options);
    },
    line(text: string) {
      $("line").textContent = text;
    },
    hang: () => sign.classList.add("in"),
    lift: () => sign.classList.remove("in"),
  };
}

export type Sign = ReturnType<typeof createSign>;
