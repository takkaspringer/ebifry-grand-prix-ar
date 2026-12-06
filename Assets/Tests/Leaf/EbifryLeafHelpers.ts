// LEAF test helpers for Ebifry GP (test-only; does not modify game logic).
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {LeafHandInteractor} from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor"
import {sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"

export function G(): any {
  return (global as any).EbifryGP
}

/** Waits for EbifryGPMain to register itself and settle into PreRace. */
export async function waitForGame(): Promise<any> {
  await sleep(1500)
  await waitUntil(() => !!G() && G().getState() === "PreRace", 15000, () => "EbifryGP not in PreRace: " + (G() ? G().getState() : "missing"))
  return G()
}

/** Finds an enabled Interactable on `<parentName>/Button` (UIKit button) or on `<parentName>` itself. */
export function findButton(parentName: string, root?: SceneObject): Interactable {
  const direct = findInteractablesByName(parentName, root, true)
  const nested = findInteractablesByName("Button", root, true).filter((i) => {
    const p = i.getSceneObject().getParent()
    return !!p && p.name === parentName
  })
  const hits = direct.concat(nested)
  if (hits.length === 0) throw new Error(`enabled button "${parentName}" not found`)
  return hits[0]
}

/** Real simulated-hand pinch on a button. */
export async function pinch(target: Interactable): Promise<void> {
  const hand = LeafHandInteractor.get("right")
  await hand.trigger(target)
  await sleep(300)
}

export function racers(): any[] {
  return G().getRacerStates()
}
