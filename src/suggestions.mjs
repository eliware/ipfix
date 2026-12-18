import catalog from "./cli/catalog.mjs";

const { commands } = catalog;
export default function suggestCommand(value) {
  const candidate = commands.find(
    (name) => name[0] === value?.[0] && Math.abs(name.length - value.length) <= 2,
  );
  return candidate && candidate !== value ? candidate : null;
}
