type Theme = "dark" | "light";

export function changeTheme(): Theme {
  const currentTheme = localStorage.getItem("theme");
  const nextTheme: Theme = currentTheme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", nextTheme);
  return nextTheme;
}
