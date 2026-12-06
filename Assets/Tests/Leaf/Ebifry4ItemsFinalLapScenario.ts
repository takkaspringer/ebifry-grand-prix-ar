// Done criterion 4: items fire immediately with real effect; FINAL LAP on leader lap 3.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame, racers} from "./EbifryLeafHelpers"

@component
export class Ebifry4ItemsFinalLapScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    g.startRace()
    await waitUntil(() => g.getState() === "Racing", 8000, () => "state=" + g.getState())
    await sleep(2000)

    // Boost on P1
    const n0 = g.lastItemEvents.length
    const v0 = racers()[0].speedKmh
    g.debugGiveItem(0, "boost")
    await sleep(300)
    const evB = g.lastItemEvents[g.lastItemEvents.length - 1]
    expect(g.lastItemEvents.length).toBeGreaterThan(n0)
    expect(evB.item).toBe("boost")
    expect(evB.racer).toBe(0)
    const v1 = racers()[0].speedKmh
    expect(v1).toBeGreaterThan(v0)

    // Hostile: frozen from the last-place racer hits the racer directly ahead
    // (leader-use intentionally backfires on itself, EbifryGPItems.ts frozen case).
    await sleep(1500)
    const rsNow = racers()
    const giver = rsNow.filter((r: any) => r.rank === 4)[0].index
    const expectedTarget = rsNow.filter((r: any) => r.rank === 3)[0].index
    const before = rsNow.map((r: any) => r.speedKmh)
    const n1 = g.lastItemEvents.length
    g.debugGiveItem(giver, "frozen")
    await sleep(300)
    expect(g.lastItemEvents.length).toBeGreaterThan(n1)
    const evF = g.lastItemEvents.filter((e: any) => e.item === "frozen").pop()
    expect(!!evF).toBe(true)
    let slowed = "blocked"
    if (evF.target >= 0 && !evF.blocked) {
      expect(evF.racer).toBe(giver)
      expect(evF.target).toBe(expectedTarget)
      const after = racers()[evF.target].speedKmh
      expect(after).toBeLessThan(before[evF.target])
      slowed = `${before[evF.target].toFixed(0)}->${after.toFixed(0)}`
    }

    // Final lap
    expect(g.finalLapShown).toBe(false)
    g.setTimeScale(8)
    await waitUntil(() => g.finalLapShown === true, 40000, () => "leader lap=" + Math.max(...racers().map((r: any) => r.lap)))
    const maxLap = Math.max(...racers().map((r: any) => r.lap))
    expect(maxLap).toBe(3)
    g.setTimeScale(1)
    print(`[LEAF-EBIFRY] C4 pass boost ${v0.toFixed(0)}->${v1.toFixed(0)} frozen P${giver + 1}->P${evF.target + 1} ${slowed} finalLap lap=${maxLap}`)
  }
}
