import app from "./app.js";

import {
    recoverState
} from "./core/recovery.js";

const PORT = process.env.PORT || 3000;

const recoveredActions = recoverState();

app.listen(PORT, () => {
    console.log("-------------------------------------");
    console.log("Alcovia AI Tool Service");
    console.log(`Recovered actions: ${recoveredActions}`);
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Tools: http://localhost:${PORT}/tools`);
    console.log("-------------------------------------");
});
