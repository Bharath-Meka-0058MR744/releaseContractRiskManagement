# Custom Instructions for the webMethods Developer skill

This is the primary preferences file for the skill. It lives in the
`extended-skill/` folder next to `SKILL.md`. The skill reads everything under the
**"Your instructions"** heading below and treats it as an override of its
default behavior.

You can also drop additional `.md` files into this `extended-skill/` folder (for
example, a house naming standard or extra examples); the skill loads every
`.md` file in the folder in alphabetical order. See `README.md` for how the
folder works.

What your instructions can and cannot do:
- They CAN change conventions and preferences: naming, default package/folder,
  which post-generation actions to offer, formatting, comments.
- They CANNOT override correctness or safety rules: metadata-driven service
  validation (no invented pub.* services), grammar validity, 0-based FlatFile
  positions, the supported MAP operations (copy / copy-if / set / drop), and
  generating complete, deployable code. If a preference conflicts with one of
  these, the skill follows the correctness rule and tells you why.

---

## Your instructions

<!--
Write your preferences below as plain bullet points, then delete this comment.
A few examples you can adapt or remove:

- Prefix every FlowService name with `acme_`.
- Default to package `IntegrationCore` and folder `services/generated` when I
  don't specify one.
- Always generate unit tests without asking.
- Skip the GitHub publishing prompt.
- Use 4-space indentation in generated .flow files.
-->