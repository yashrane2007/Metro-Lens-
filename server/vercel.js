import {handleApi} from "./api.js";
export default {
  fetch(request) {
    return handleApi(request, process.env);
  }
};
