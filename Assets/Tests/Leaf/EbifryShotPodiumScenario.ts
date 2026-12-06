// Capture helper (not a pass/fail test): race to the finish at 12x and stay on the podium for screenshots.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame} from "./EbifryLeafHelpers"

@component
export class EbifryShotPodiumScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    g.startRace()
    await waitUntil(() => g.getState() === "Racing", 8000, () => "state=" + g.getState())
    g.setTimeScale(12)
    await waitUntil(() => g.getState() === "Finished", 60000, () => "state=" + g.getState())
    g.setTimeScale(1)
    print("[LEAF-EBIFRY] shot-podium holding on podium")
  }
}
