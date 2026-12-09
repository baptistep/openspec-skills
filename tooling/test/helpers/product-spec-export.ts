import {
  fileNameForUseCase,
  renderAutonomyRules,
  renderBusinessRules,
  renderCapability,
  renderEntities,
  renderProductBrief,
  renderProposal,
  renderSystems,
  renderUseCase,
  renderUseCaseDiagram,
  type FileMap,
} from "../../src/what/serialize";
import type { What } from "../../src/what/types";

/**
 * An export in the layout used before format version 5:
 * one `product-spec` change holding every artifact, and `openspec/factory.json`.
 * `product` is what factory.json recorded, such as `{ type: "app", idea }`.
 */
export function productSpecExport(what: What, product: unknown = what.product): FileMap {
  const dir = `openspec/changes/${what.changeName}`;
  const files: FileMap = {
    "openspec/config.yaml": "schema: product-spec\n",
    "openspec/factory.json": `${JSON.stringify({ formatVersion: 3, schemaVersion: 3, product, change: what.changeName, counters: what.counters }, null, 2)}\n`,
    "openspec/schemas/product-spec/schema.yaml": "name: product-spec\nversion: 3\n",
    [`${dir}/.openspec.yaml`]: `schema: product-spec\ncreated: ${what.created}\n`,
    [`${dir}/product.md`]: renderProductBrief(what),
    [`${dir}/proposal.md`]: renderProposal(what),
    [`${dir}/use-cases/diagram.md`]: renderUseCaseDiagram(what),
    [`${dir}/business-rules.md`]: renderBusinessRules(what),
    [`${dir}/autonomy.md`]: renderAutonomyRules(what),
    [`${dir}/entities.md`]: renderEntities(what),
    [`${dir}/systems.md`]: renderSystems(what),
  };
  for (const u of what.useCases) files[`${dir}/use-cases/${fileNameForUseCase(u)}`] = renderUseCase(u);
  for (const c of what.capabilities) files[`${dir}/specs/${c.id}/spec.md`] = renderCapability(c);
  return files;
}
