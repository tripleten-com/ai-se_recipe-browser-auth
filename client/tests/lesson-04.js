import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import {
  test,
  assert,
  normalize,
  runGates,
  checkBehavior,
  incrementPass,
  incrementFail,
  summary,
} from "./lib/utils.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLIENT = resolve(__dirname, "..");

function read(relPath) {
  try {
    return readFileSync(resolve(CLIENT, relPath), "utf8");
  } catch {
    return null;
  }
}

function has(content, str) {
  if (!content) return false;
  return normalize(content).includes(normalize(str));
}

function nq(str) {
  return str ? str.replace(/"/g, "'") : null;
}

runGates(CLIENT);

const api = read("src/utils/api.ts");
const login = read("src/pages/LoginPage.tsx");
const register = read("src/pages/RegisterPage.tsx");

test("api.ts exports loginUser", () => {
  assert(
    has(api, "loginUser"),
    "Add an exported loginUser(email, password) function to api.ts",
  );
});

test("api.ts loginUser calls POST /auth/login", () => {
  assert(
    has(api, "/auth/login") &&
      (has(api, "method: 'POST'") || has(api, 'method: "POST"')),
    "loginUser should POST to ${BASE_URL}/auth/login",
  );
});

test("api.ts exports registerUser", () => {
  assert(
    has(api, "registerUser"),
    "Add an exported registerUser(name, email, password) function to api.ts",
  );
});

test("api.ts registerUser calls POST /auth/register", () => {
  assert(
    has(api, "/auth/register"),
    "registerUser should POST to ${BASE_URL}/auth/register",
  );
});

test("loginUser return type includes token and CurrentUser", () => {
  assert(
    has(api, "Promise<{ token: string; user: CurrentUser }>"),
    "Annotate loginUser's return type as Promise<{ token: string; user: CurrentUser }>",
  );
});

// POST /auth/register responds with { data: { userId, name, email } } and
// request() unwraps `data`, so registerUser resolves to { userId, name, email }.
function registerUserReturnType(content) {
  if (!content) return null;
  const match = content.match(
    /registerUser\s*(?:=\s*(?:async\s*)?)?\([\s\S]*?\)\s*:\s*Promise<([\s\S]*?)>\s*(?:\{|=>)/,
  );
  return match ? match[1].replace(/\s+/g, "").replace(/'/g, '"') : null;
}

function isRegisterResponseType(type) {
  if (!type) return false;
  const keys = ["email", "name", "userId"];
  const literal = type.match(/^\{(.*)\}$/);
  if (literal) {
    const props = literal[1].split(/[;,]/).filter(Boolean);
    return (
      props.length === keys.length &&
      props.every((prop) => /^\w+\??:string$/.test(prop)) &&
      props.map((prop) => prop.split(/\??:/)[0]).sort().join() === keys.join()
    );
  }
  if (type === 'Omit<CurrentUser,"likes">') return true;
  const pick = type.match(/^Pick<CurrentUser,(.*)>$/);
  if (pick) {
    return pick[1].split("|").map((key) => key.replace(/"/g, "")).sort().join() === keys.join();
  }
  return false;
}

test("registerUser return type matches the register response", () => {
  assert(
    isRegisterResponseType(registerUserReturnType(api)),
    "Annotate registerUser's return type with what POST /auth/register returns: Promise<{ userId: string; name: string; email: string }>",
  );
});

test("LoginPage imports loginUser", () => {
  assert(
    has(login, "loginUser"),
    "Import loginUser from api.ts in LoginPage.tsx",
  );
});

test("LoginPage calls the auth context login function", () => {
  assert(
    has(login, "useAuth") && (has(login, ".login(") || has(login, "login(")),
    "Call login(token, user) from useAuth() after a successful loginUser call",
  );
});

test("LoginPage navigates after login", () => {
  assert(has(login, "navigate"), 'Call navigate("/") after a successful login');
});

test("RegisterPage imports registerUser", () => {
  assert(
    has(register, "registerUser"),
    "Import registerUser from api.ts in RegisterPage.tsx",
  );
});

test("RegisterPage navigates to /login on success", () => {
  assert(
    has(nq(register), "navigate('/login')") || has(nq(register), "'/login'"),
    'Call navigate("/login") after a successful registration',
  );
});

{
  const behaviorHints = {
    "submitting the login form POSTs to /auth/login with the credentials":
      "Call loginUser(email, password) when the form is submitted",
    "a successful login stores the token and navigates home":
      "Store the token in localStorage and navigate to / on successful login",
    "a successful registration POSTs to /auth/register and navigates to /login":
      "Call registerUser and navigate to /login on successful registration",
  };

  const result = checkBehavior(CLIENT, "tests/lib/lesson-04.behavior.test.tsx");
  if (result.tests.length > 0) {
    const headingIcon = result.ok ? "✅" : "❌";
    console.log(`${headingIcon} Behavior Tests`);
    result.tests.forEach((t) => {
      const icon = t.passed ? "✅" : "❌";
      const hint = t.passed ? "" : ` — ${behaviorHints[t.name] || ""}`;
      console.log(`  ${icon} ${t.name}${hint}`);
      if (t.passed) incrementPass();
      else incrementFail();
    });
    if (!result.ok) {
      const indentedMessage = result.message
        .split("\n")
        .map((line) => (line ? "  " + line : line))
        .join("\n");
      console.log(indentedMessage);
    }
  } else if (!result.ok) {
    console.log("❌ Behavior tests —");
    console.log(result.message);
    incrementFail();
  }
}

summary("V1Y2WDhR");
