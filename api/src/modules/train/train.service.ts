import { trainCollection, type Train } from "./train.model.ts";


const allTrainData = async(): Promise<Train[]> => {
    const cursor = trainCollection.find();
    const result = await cursor.toArray();
    return result;
}


export default {
    allTrainData
}




