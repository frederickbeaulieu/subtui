// A registry's names, each as its own value: tagsOf(SECTION_REGISTRY).albums is "albums",
// so a name written where its union is expected is checked against the registry.
export const tagsOf = <Name extends string>(registry: Record<Name, unknown>) =>
	Object.fromEntries(Object.keys(registry).map((name) => [name, name])) as {
		readonly [Tag in Name]: Tag;
	};
