import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {Ebifry1DioramaScenario} from "./Ebifry1DioramaScenario"
import {Ebifry2StartRaceScenario} from "./Ebifry2StartRaceScenario"
import {Ebifry3SelectionScenario} from "./Ebifry3SelectionScenario"
import {Ebifry4ItemsFinalLapScenario} from "./Ebifry4ItemsFinalLapScenario"
import {Ebifry5FinishRetryScenario} from "./Ebifry5FinishRetryScenario"
import {EbifryShotPodiumScenario} from "./EbifryShotPodiumScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "c1-diorama", typename: Ebifry1DioramaScenario.getTypeName()},
    {id: "c2-start-race", typename: Ebifry2StartRaceScenario.getTypeName()},
    {id: "c3-selection", typename: Ebifry3SelectionScenario.getTypeName()},
    {id: "c4-items-finallap", typename: Ebifry4ItemsFinalLapScenario.getTypeName()},
    {id: "c5-finish-retry", typename: Ebifry5FinishRetryScenario.getTypeName()},
    {id: "shot-podium", typename: EbifryShotPodiumScenario.getTypeName()},
  ]
}
