// Done criterion 3: select via marker / standings row, info card, re-select deselects.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame, findButton, pinch, racers} from "./EbifryLeafHelpers"

@component
export class Ebifry3SelectionScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    g.startRace()
    await waitUntil(() => g.getState() === "Racing", 8000, () => "state=" + g.getState())
    await sleep(1500)
    g.setTimeScale(0.1) // nearly freeze racers so the hand can reach the moving marker

    // Marker select (real hand pinch on P2's pill)
    const pill = findButton("Pill", findSceneObjectByName("RacerMarker_P2"))
    await pinch(pill)
    await sleep(300)
    expect(g.selectedIndex).toBe(1)
    const card = findSceneObjectByName("RacerInfoCard")
    expect(card.isEnabledInHierarchy).toBe(true)

    // Same racer again via marker -> deselect
    await pinch(findButton("Pill", findSceneObjectByName("RacerMarker_P2")))
    await sleep(300)
    expect(g.selectedIndex).toBe(-1)
    expect(card.enabled).toBe(false)

    // Standings row select (Row1 = current leader)
    const leader = racers().filter((r: any) => r.rank === 1)[0].index
    await pinch(findButton("Row1"))
    await sleep(300)
    const viaRow = g.selectedIndex
    expect(viaRow).toBe(leader)
    expect(card.enabled).toBe(true)
    // Same row again -> deselect (rank frozen at timeScale 0.1)
    await pinch(findButton("Row1"))
    await sleep(300)
    expect(g.selectedIndex).toBe(-1)
    g.setTimeScale(1)
    print(`[LEAF-EBIFRY] C3 pass marker=P2 row1=P${viaRow + 1}`)
  }
}
