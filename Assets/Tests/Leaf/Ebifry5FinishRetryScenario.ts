// Done criterion 5: all finish -> correct order/times, podium; pinch RETRY resets; can race again.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame, findButton, pinch, racers} from "./EbifryLeafHelpers"

@component
export class Ebifry5FinishRetryScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    g.startRace()
    await waitUntil(() => g.getState() === "Racing", 8000, () => "state=" + g.getState())
    g.setTimeScale(12)
    await waitUntil(() => g.getState() === "Finished", 60000, () => "state=" + g.getState() + " t=" + g.raceTime)
    g.setTimeScale(1)

    const order: number[] = g.finishOrder.slice()
    expect(order.length).toBe(4)
    const uniq: any = {}
    for (const i of order) uniq[i] = true
    expect(Object.keys(uniq).length).toBe(4)
    for (let k = 0; k < 4; k++) expect(g.finishTimes[order[k]]).toBeGreaterThan(0)
    for (let k = 1; k < 4; k++) expect(g.finishTimes[order[k]] >= g.finishTimes[order[k - 1]]).toBe(true)
    const podium = findSceneObjectByName("Podium")
    expect(podium.isEnabledInHierarchy).toBe(true)
    const results = order.map((i) => "P" + (i + 1)).join(",")
    const times = order.map((i) => g.finishTimes[i].toFixed(1) + (g.finishEstimated[i] ? "e" : "")).join(",")

    await sleep(1000)
    await pinch(findButton("RetryButton"))
    await waitUntil(() => g.getState() === "PreRace", 3000, () => "state=" + g.getState())
    expect(g.finishOrder.length).toBe(0)
    expect(g.finalLapShown).toBe(false)
    expect(podium.enabled).toBe(false)
    for (const r of racers()) {
      expect(r.finished).toBe(false)
      expect(r.progress).toBeCloseTo(0, 1)
    }

    // Race again
    await pinch(findButton("StartButton"))
    await waitUntil(() => g.getState() === "Countdown", 3000, () => "state=" + g.getState())
    print(`[LEAF-EBIFRY] C5 pass results=${results} times=${times}`)
  }
}
