// What the injection functions share: a node id given as a value or a getter.

/** A node id as an injection function takes it: a value, or a getter read when it is needed. */
export type NodeIdInput = string | undefined | (() => string | undefined);

/** A node id given as a value or a getter, as a getter. */
export const getter = (id: NodeIdInput) => (): string | undefined =>
    typeof id === "function" ? id() : id;
