export type ReplyStep = { title: string; text: string; href?: string; cta?: string };
/** The assistant's answer, as the sender sees it. */
export type ContactReply = { title: string; body: string; steps: ReplyStep[]; category: string; team: boolean };
